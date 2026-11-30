import { useEffect, useRef, useState } from "react";
import { CalendarClock, Check, ChevronDown, ChevronUp, Gift, X } from "lucide-react";

type PromoFloatingProps = { mode?: "welcome" | "compact" };

const DISPLAY_FROM = new Date("2026-11-30T00:00:00");
const END = new Date("2027-01-01T00:00:00");

export default function PromoFloating({ mode = "compact" }: PromoFloatingProps) {
  const [now, setNow] = useState(() => new Date());
  const [expanded, setExpanded] = useState(mode === "welcome");
  const [seconds, setSeconds] = useState(30);
  const rootRef = useRef<HTMLDivElement>(null);
  const active = now >= DISPLAY_FROM && now < END;

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (mode !== "welcome" || !active || !expanded) return;
    if (seconds <= 0) { setExpanded(false); return; }
    const id = window.setTimeout(() => setSeconds(value => value - 1), 1000);
    return () => window.clearTimeout(id);
  }, [mode, active, expanded, seconds]);

  useEffect(() => {
    if (mode !== "compact" || !expanded) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setExpanded(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [mode, expanded]);

  if (!active) return null;

  const details = (
    <>
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.12em] text-[#F4C36B]">
        <Gift className="h-4 w-4" /> Offre spéciale de fin d’année
      </div>
      <p className="mt-2 text-2xl font-extrabold leading-tight text-white sm:text-3xl">Jusqu’à 15 % de réduction</p>
      <p className="mt-2 text-sm leading-relaxed text-white/85">10 % sur toutes nos offres. 15 % à partir de 10 hectares.</p>
      <div className="mt-3 flex items-center gap-2 text-xs text-white/75">
        <CalendarClock className="h-4 w-4 shrink-0" /> Du 1er au 31 décembre 2026
      </div>
      <div className="mt-4 flex items-start gap-2 rounded-xl border border-white/15 bg-white/10 p-3 text-xs leading-relaxed text-white/90">
        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#F4C36B]" />
        <span>Parrainez 1 hectare et bénéficiez de 50 % de réduction sur une mensualité.</span>
      </div>
    </>
  );

  if (mode === "welcome") return (
    <div ref={rootRef} className="promo-float promo-welcome" role="dialog" aria-label="Promotion de fin d’année">
      {expanded ? (
        <div className="relative overflow-hidden rounded-2xl border border-[#E8B65E]/60 bg-gradient-to-br from-[#00643C] via-[#005331] to-[#003B28] p-5 text-white shadow-2xl sm:p-6">
          <button type="button" onClick={() => setExpanded(false)} aria-label="Fermer la promotion" className="absolute right-3 top-3 rounded-full p-2 text-white/80 transition hover:bg-white/15 hover:text-white"><X className="h-4 w-4" /></button>
          {details}
          <p className="mt-3 text-[11px] text-white/55">Fermeture automatique dans {seconds} s</p>
        </div>
      ) : (
        <button type="button" onClick={() => { setExpanded(true); setSeconds(30); }} className="flex items-center gap-2 rounded-full border border-[#E8B65E] bg-[#00643C] px-4 py-3 text-sm font-semibold text-white shadow-xl transition hover:-translate-y-0.5">
          <Gift className="h-4 w-4 text-[#F4C36B]" /> Offre de fin d’année <ChevronUp className="h-4 w-4" />
        </button>
      )}
    </div>
  );

  return (
    <div ref={rootRef} className="promo-float promo-compact">
      {expanded ? (
        <div className="w-[min(340px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#E8B65E]/60 bg-gradient-to-br from-[#00643C] via-[#005331] to-[#003B28] p-4 text-white shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="mb-2 flex justify-end"><button type="button" onClick={() => setExpanded(false)} aria-label="Réduire la promotion" className="rounded-full p-1.5 text-white/80 hover:bg-white/15"><ChevronDown className="h-4 w-4" /></button></div>
          {details}
        </div>
      ) : (
        <button type="button" onClick={() => setExpanded(true)} className="flex items-center gap-2 rounded-full border border-[#E8B65E] bg-[#00643C] px-3 py-2.5 text-xs font-bold text-white shadow-xl transition hover:-translate-y-0.5">
          <Gift className="h-4 w-4 text-[#F4C36B]" /> -10 % à -15 % <ChevronUp className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
