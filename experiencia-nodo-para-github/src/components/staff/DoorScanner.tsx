"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, CameraOff, Check, LayoutDashboard, Loader2, LogOut, Search, ShieldAlert, X } from "lucide-react";
import { PyramidMark } from "@/components/brand/BrandMarks";
import { logoutAction } from "@/lib/staff-actions";
import type { DoorEvent, DoorStats, DoorTicket, ScanResult } from "@/lib/checkin";

/**
 * Escáner de puerta. Pensado para celular en vertical, de noche y con poca luz:
 * textos grandes, resultado a pantalla completa, vibración y pausa entre lecturas.
 * Nunca muestra precios ni recaudación.
 */
type Shown = ScanResult & { offline?: boolean };
type Local = Record<string, { at: string; vip: boolean }>;
const LOCAL_KEY = "nodo-demo-checkins";
const PAUSE_MS = 2500;
const hhmm = (iso?: string | null) => (iso ? new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Argentina/Buenos_Aires" }).format(new Date(iso)) : "");

function readLocal(): Local {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || "{}") as Local; } catch { return {}; }
}
function writeLocal(v: Local) {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(v)); } catch { /* sin almacenamiento: se pierde al recargar */ }
}

export function DoorScanner({ events, staff, isAdmin, demo }: { events: DoorEvent[]; staff: string; isAdmin: boolean; demo: boolean }) {
  const [eventId, setEventId] = useState(events[0]?.id ?? "");
  const [stats, setStats] = useState<DoorStats | null>(null);
  const [cam, setCam] = useState<"off" | "starting" | "on" | "error">("off");
  const [camErr, setCamErr] = useState("");
  const [shown, setShown] = useState<Shown | null>(null);
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<DoorTicket[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [local, setLocal] = useState<Local>({});

  const scanner = useRef<import("html5-qrcode").Html5Qrcode | null>(null);
  const busy = useRef(false);
  const last = useRef({ text: "", at: 0 });
  const wake = useRef<WakeLockSentinel | null>(null);
  const eventRef = useRef(eventId);
  eventRef.current = eventId;
  const qRef = useRef(q);
  qRef.current = q;

  useEffect(() => { if (demo) setLocal(readLocal()); }, [demo]);

  // ---------------------------------------------------------------- contador
  const loadStats = useCallback(async () => {
    if (!eventRef.current) return;
    try {
      const r = await fetch(`/api/checkin/stats?e=${eventRef.current}`, { cache: "no-store" });
      if (r.status === 401) { window.location.href = "/checkin/login"; return; }
      if (r.ok) setStats(await r.json());
    } catch { /* sin señal: se reintenta en el próximo ciclo */ }
  }, []);
  useEffect(() => {
    loadStats();
    const t = setInterval(loadStats, 8000);
    return () => clearInterval(t);
  }, [eventId, loadStats]);

  // ---------------------------------------------------------------- validar
  const validate = useCallback(async (identifier: string) => {
    let res: Shown;
    try {
      const r = await fetch("/api/checkin/scan", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ event_id: eventRef.current, identifier }),
      });
      if (r.status === 401) { window.location.href = "/checkin/login"; return; }
      res = r.ok ? await r.json() : { result: "INVALID" };
    } catch { res = { result: "INVALID", offline: true }; }

    // Demo: no hay base, este celular recuerda quién ya entró.
    if (res.demo && res.result === "OK" && res.short_code) {
      const cur = readLocal();
      const prev = cur[res.short_code];
      if (prev) res = { ...res, result: "ALREADY_USED", checked_in_at: prev.at };
      else { cur[res.short_code] = { at: res.checked_in_at ?? new Date().toISOString(), vip: !!res.is_vip }; writeLocal(cur); }
      setLocal(cur);
    }
    const pattern = res.result === "OK" ? (res.is_vip ? [90, 70, 90] : [90]) : [320, 120, 320];
    try { navigator.vibrate?.(pattern); } catch { /* sin vibración */ }
    setShown(res);
    loadStats();
  }, [loadStats]);

  // ---------------------------------------------------------------- cámara
  const onDecode = useCallback((text: string) => {
    const now = Date.now();
    if (busy.current) return;
    if (text === last.current.text && now - last.current.at < PAUSE_MS) return;
    busy.current = true;
    last.current = { text, at: now };
    try { scanner.current?.pause(true); } catch { /* ya pausado */ }
    validate(text);
  }, [validate]);

  async function startCam() {
    setCam("starting"); setCamErr("");
    try {
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
      if (!scanner.current) scanner.current = new Html5Qrcode("qr-reader", { formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE], verbose: false });
      await scanner.current.start(
        { facingMode: "environment" },
        { fps: 12, qrbox: (w: number, h: number) => { const s = Math.floor(Math.min(w, h) * 0.72); return { width: s, height: s }; }, aspectRatio: 1 },
        onDecode, () => {},
      );
      setCam("on");
      try { wake.current = await navigator.wakeLock?.request("screen"); } catch { /* pantalla puede apagarse */ }
    } catch (e) {
      setCam("error");
      setCamErr(e instanceof Error && /Permission|NotAllowed/i.test(e.message + e.name) ? "Permití el uso de la cámara en el navegador." : "No se pudo abrir la cámara. Usá la búsqueda manual.");
    }
  }
  async function stopCam() {
    try { await scanner.current?.stop(); } catch { /* ya detenida */ }
    try { await wake.current?.release(); } catch { /* nada */ }
    setCam("off");
  }
  useEffect(() => () => { scanner.current?.stop().catch(() => {}); wake.current?.release().catch(() => {}); }, []);

  function next() {
    setShown(null);
    last.current.at = Date.now();
    busy.current = false;
    try { if (cam === "on") scanner.current?.resume(); } catch { /* reanudar */ }
    if (rows && qRef.current.trim().length >= 2) search(qRef.current);
  }

  // ---------------------------------------------------------------- búsqueda manual
  const seq = useRef(0);
  const search = useCallback(async (term: string) => {
    const id = ++seq.current; // solo vale la respuesta de la última búsqueda
    if (term.trim().length < 2) { setRows(null); setSearching(false); return; }
    setSearching(true);
    try {
      const r = await fetch(`/api/checkin/search?e=${eventRef.current}&q=${encodeURIComponent(term.trim())}`, { cache: "no-store" });
      if (r.status === 401) { window.location.href = "/checkin/login"; return; }
      const d = await r.json();
      if (id === seq.current) setRows(d.rows ?? []);
    } catch { if (id === seq.current) setRows([]); } finally { if (id === seq.current) setSearching(false); }
  }, []);
  useEffect(() => {
    const t = setTimeout(() => search(q), 300);
    return () => clearTimeout(t);
  }, [q, eventId, search]);

  const inside = demo ? Object.keys(local).length : stats?.inside ?? 0;
  const vipInside = demo ? Object.values(local).filter((x) => x.vip).length : stats?.vipInside ?? 0;
  const vipTotal = stats ? (stats.vipStock || stats.vipIssued) : 0;

  return (
    <div className="min-h-dvh pb-10">
      <header className="sticky top-0 z-30 border-b border-line bg-ink/94 backdrop-blur-xl">
        <div className="mx-auto flex h-[58px] max-w-[560px] items-center gap-3 px-4">
          <PyramidMark className="h-6 w-7 shrink-0" />
          <div className="min-w-0 flex-1">
            {events.length > 1 ? (
              <select aria-label="Evento" value={eventId} onChange={(e) => { setEventId(e.target.value); setRows(null); }} className="w-full truncate bg-transparent text-[13px] font-semibold text-cream focus:outline-none">
                {events.map((e) => <option key={e.id} value={e.id} className="bg-ink">{e.title}{e.subtitle ? ` · ${e.subtitle}` : ""}</option>)}
              </select>
            ) : <p className="truncate text-[13px] font-semibold">{events[0]?.title ?? "Sin eventos"}</p>}
            <p className="truncate text-[11px] text-mute">Puerta · {staff}</p>
          </div>
          {isAdmin && <Link href="/admin" aria-label="Panel" className="grid size-10 place-items-center rounded-full border border-line"><LayoutDashboard className="size-[18px]" /></Link>}
          <form action={logoutAction}><input type="hidden" name="area" value="checkin" /><button aria-label="Salir" className="grid size-10 place-items-center rounded-full border border-line"><LogOut className="size-[18px]" /></button></form>
        </div>
        <div className="mx-auto grid max-w-[560px] grid-cols-2 gap-2 px-4 pb-3" aria-live="polite">
          <Counter label="Adentro" value={inside} total={stats?.capacity ?? 0} />
          <Counter label="VIP" value={vipInside} total={vipTotal} gold />
        </div>
      </header>

      <main className="mx-auto max-w-[560px] px-4 pt-4">
        {demo && <p className="mb-3 rounded-xl border border-gold/25 bg-gold/[0.06] px-3.5 py-2.5 text-[12px] text-cream/85"><b className="text-gold-hi">Modo demo</b> · sin base, este celular recuerda quién ya entró.</p>}

        <section aria-label="Escáner" className="relative overflow-hidden rounded-[22px] border border-line bg-black">
          <div id="qr-reader" className="aspect-square w-full [&_video]:!h-full [&_video]:!w-full [&_video]:object-cover" />
          {cam !== "on" && (
            <div className="absolute inset-0 grid place-items-center bg-ink-2 p-6 text-center">
              <div>
                <span className="mx-auto grid size-16 place-items-center rounded-full border border-gold/40 text-gold">{cam === "error" ? <CameraOff className="size-7" /> : <Camera className="size-7" />}</span>
                <p className="mt-4 text-[15px] font-semibold">{cam === "error" ? "Cámara no disponible" : "Escanear pases"}</p>
                <p className="mt-1 text-[12.5px] text-mute">{cam === "error" ? camErr : "Apuntá al QR del pase. Valida solo, una vez por persona."}</p>
                <button type="button" onClick={startCam} disabled={cam === "starting"} className="btn btn-gold mt-5 h-12 px-8">
                  {cam === "starting" ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />} {cam === "error" ? "Reintentar" : "Activar cámara"}
                </button>
              </div>
            </div>
          )}
          {cam === "on" && (
            <button type="button" onClick={stopCam} className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-black/55 text-cream backdrop-blur" aria-label="Apagar cámara"><CameraOff className="size-[18px]" /></button>
          )}
        </section>

        <section aria-label="Búsqueda manual" className="mt-5">
          <p className="label text-mute">Plan B · búsqueda manual</p>
          <div className="relative mt-2">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-dim" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Apellido, nombre o ND-XXXX" aria-label="Buscar por nombre o código" autoCapitalize="characters" className="input h-14 pl-11 text-[16px]" />
            {searching && <Loader2 className="absolute right-4 top-1/2 size-4 -translate-y-1/2 animate-spin text-dim" />}
          </div>
          {rows && (
            <ul className="mt-3 grid gap-2">
              {rows.map((r) => {
                const used = demo && local[r.short_code] ? local[r.short_code].at : r.status === "USED" ? r.checked_in_at ?? "" : null;
                return (
                  <li key={r.short_code} className="flex items-center gap-3 rounded-2xl border border-white/8 bg-ink-2 p-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold">{r.attendee_name}</p>
                      <p className="truncate text-[12px] text-mute"><span className="font-mono text-gold">{r.short_code}</span> · {r.is_courtesy ? "Cortesía · " : ""}{r.category_label}</p>
                    </div>
                    {r.status === "REVOKED" ? <span className="text-[12px] font-semibold text-[#ffb000]">Anulado</span>
                      : used !== null ? <span className="text-right text-[12px] font-semibold text-err">Ya ingresó<br /><span className="font-normal text-mute">{hhmm(used)} hs</span></span>
                      : <button type="button" onClick={() => { busy.current = true; try { scanner.current?.pause(true); } catch { /* */ } validate(r.short_code); }} className="btn btn-gold h-11 shrink-0 px-4 text-[12px]">Dar ingreso</button>}
                  </li>
                );
              })}
              {!rows.length && !searching && <li className="py-4 text-center text-[13px] text-mute">Sin resultados.</li>}
            </ul>
          )}
        </section>
      </main>

      {shown && <ResultOverlay r={shown} onNext={next} />}
    </div>
  );
}

function Counter({ label, value, total, gold }: { label: string; value: number; total: number; gold?: boolean }) {
  return (
    <div className="flex items-baseline justify-between rounded-xl border border-white/8 bg-ink-2 px-3 py-2">
      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-mute">{label}</span>
      <span className={`display-n text-[20px] tabular-nums ${gold ? "text-gold-hi" : ""}`}>{value}<span className="text-[13px] text-dim"> / {total}</span></span>
    </div>
  );
}

function ResultOverlay({ r, onNext }: { r: Shown; onNext: () => void }) {
  const ok = r.result === "OK";
  const vip = ok && r.is_vip;
  const used = r.result === "ALREADY_USED";
  const title = ok ? "ACCESO HABILITADO" : used ? "YA INGRESÓ" : r.offline ? "SIN CONEXIÓN" : r.result === "REVOKED" ? "ACCESO ANULADO" : r.result === "WRONG_EVENT" ? "ES DE OTRO EVENTO" : "QR INVÁLIDO";
  const bg = vip ? "bg-[linear-gradient(160deg,#f6e3b4_0%,#d8b06a_45%,#8e6b33_100%)] text-ink"
    : ok ? "bg-[#0d3b20] text-cream" : used ? "bg-[#4a0f0c] text-cream" : "bg-[#4a3200] text-cream";
  const Icon = ok ? Check : used ? X : ShieldAlert;
  return (
    <div role="alertdialog" aria-modal="true" aria-label={title} className={`fixed inset-0 z-50 flex flex-col ${bg}`}>
      <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col items-center justify-center px-6 text-center">
        <span className={`grid size-24 place-items-center rounded-full ${vip ? "bg-ink/90 text-gold-hi" : ok ? "bg-[#22c55e] text-ink" : used ? "bg-[#ef4444] text-ink" : "bg-[#ffb000] text-ink"}`}><Icon className="size-12" strokeWidth={2.5} /></span>
        <p className="mt-6 text-[15px] font-bold tracking-[0.18em]">{title}</p>
        {(ok || used) && r.category_label && (
          <p className={`display mt-4 text-[clamp(40px,12vw,64px)] leading-[0.95] ${vip ? "" : ok ? "text-[#86efac]" : ""}`}>
            {r.is_vip ? "VIP" : r.is_courtesy ? "CORTESÍA" : "GENERAL"}
          </p>
        )}
        {vip && <p className="mt-2 text-[14px] font-semibold">Colocar pulsera VIP</p>}
        {r.attendee_name && <p className="mt-5 text-[24px] font-semibold leading-tight">{r.attendee_name}</p>}
        {r.category_label && <p className={`mt-1 text-[13px] ${vip ? "text-ink/75" : "text-cream/70"}`}>{r.category_label}{r.short_code ? ` · ${r.short_code}` : ""}</p>}
        {used && <p className="mt-5 rounded-full bg-black/30 px-5 py-2 text-[16px] font-semibold">Ingresó a las {hhmm(r.checked_in_at)} hs</p>}
        {!ok && !used && <p className="mt-4 max-w-[320px] text-[14px] text-cream/80">{r.offline ? "No hay señal. Probá de nuevo o buscá por código." : r.result === "REVOKED" ? "Este acceso fue anulado. No puede ingresar." : r.result === "WRONG_EVENT" ? "El pase es válido pero para otra fecha." : "El código no existe. Pedí el pase original o buscá por nombre."}</p>}
      </div>
      <div className="mx-auto w-full max-w-[560px] px-6 pb-[max(24px,env(safe-area-inset-bottom))]">
        <button type="button" onClick={onNext} autoFocus className={`h-16 w-full rounded-2xl text-[15px] font-bold tracking-[0.14em] ${vip ? "bg-ink text-gold-hi" : "bg-white/95 text-ink"}`}>ESCANEAR SIGUIENTE</button>
      </div>
    </div>
  );
}
