import { useEffect, useMemo, useState } from "react";
import { Gift, Sparkles, X } from "lucide-react";

type Campaign = { id: string; title: string; message: string; from: string; until: string; };
const campaigns: Campaign[] = [
  { id: "year-end-2026", title: "Merci pour votre confiance", message: "À l’approche de la nouvelle année, toute l’équipe AgriCapital tient à vous remercier de la confiance que vous lui accordez. Votre projet agricole compte. Nous restons mobilisés à vos côtés pour assurer son suivi avec sérieux, attention et continuité. Nous vous souhaitons, ainsi qu’à vos proches, une année paisible et pleine de belles avancées.", from: "2026-12-26", until: "2027-01-03" },
  { id: "new-year-2027", title: "Belle et heureuse année 2027", message: "Chers clients, recevez nos meilleurs vœux de santé, de paix et de réussite. Merci de faire confiance à AgriCapital pour votre projet agricole. Que cette nouvelle année soit marquée par des avancées concrètes, un suivi attentif et de belles perspectives pour votre plantation et votre famille.", from: "2027-01-01", until: "2027-01-04" },
  { id: "womens-day", title: "Hommage aux femmes", message: "En cette Journée internationale des droits des femmes, AgriCapital salue toutes les femmes qui entreprennent, travaillent, transmettent et contribuent à la vie de nos familles et de nos communautés. Nous vous souhaitons une belle journée.", from: "2027-03-08", until: "2027-03-09" },
  { id: "labour-day", title: "Bonne fête du Travail", message: "En cette journée dédiée au travail, nous saluons votre engagement et celui de toutes les personnes qui contribuent, chaque jour, à faire avancer leurs projets. Merci de cheminer avec AgriCapital. Excellente fête du Travail à vous et à vos proches.", from: "2027-05-01", until: "2027-05-02" },
  { id: "independence-day", title: "Bonne fête de l’Indépendance", message: "À l’occasion de la fête nationale de la Côte d’Ivoire, AgriCapital vous adresse ses meilleurs vœux. Que cette journée soit placée sous le signe de la paix, de l’unité et de l’espérance. Merci de faire partie de notre communauté de clients.", from: "2027-08-07", until: "2027-08-08" },
  { id: "christmas", title: "Joyeux Noël", message: "En cette fête de Noël, toute l’équipe AgriCapital vous adresse, ainsi qu’à votre famille, ses pensées les plus chaleureuses. Que cette période vous apporte paix, joie et sérénité. Merci pour votre confiance et pour le chemin parcouru ensemble.", from: "2027-12-24", until: "2027-12-27" },
];
const localDate = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Abidjan", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

export default function ClientSeasonalMessage() {
  const active = useMemo(() => {
    const today = localDate();
    return campaigns.find((item) => today >= item.from && today < item.until) ?? null;
  }, []);
  const [open, setOpen] = useState(false);
  const [launcher, setLauncher] = useState(false);

  useEffect(() => {
    if (!active) return;
    const key = "agricapital-client-message-" + active.id + "-v1";
    let alreadySeen = false;
    try { alreadySeen = localStorage.getItem(key) === "1"; } catch { /* Storage unavailable. */ }
    setLauncher(true);
    if (!alreadySeen) {
      const timer = window.setTimeout(() => setOpen(true), 1800);
      return () => window.clearTimeout(timer);
    }
  }, [active]);

  useEffect(() => {
    if (!active || !open) return;
    const key = "agricapital-client-message-" + active.id + "-v1";
    const close = () => {
      try { localStorage.setItem(key, "1"); } catch { /* Storage unavailable. */ }
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    const timer = window.setTimeout(close, 18000);
    window.addEventListener("keydown", onKeyDown);
    return () => { window.clearTimeout(timer); window.removeEventListener("keydown", onKeyDown); };
  }, [active, open]);

  if (!active) return null;
  const close = () => {
    try { localStorage.setItem("agricapital-client-message-" + active.id + "-v1", "1"); } catch { /* Storage unavailable. */ }
    setOpen(false);
  };

  return (
    <>
      {launcher && !open && (
        <button type="button" onClick={() => setOpen(true)} aria-label={"Afficher le message AgriCapital : " + active.title}
          className="fixed bottom-[calc(env(safe-area-inset-bottom)+1.25rem)] right-3 z-[110] flex min-h-11 items-center gap-2 rounded-full border border-[#D5B15C]/70 bg-[#064A30] px-4 py-2.5 text-xs font-bold text-white shadow-xl transition hover:-translate-y-0.5 sm:right-5">
          <Gift className="h-4 w-4 text-[#E8C77A]" /> Un message pour vous <Sparkles className="h-3.5 w-3.5 text-[#E8C77A]" />
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-[#071B12]/75 p-4 backdrop-blur-sm"
          role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="client-seasonal-title"
            className="relative my-auto w-full max-w-md overflow-hidden rounded-3xl border border-[#D5B15C]/60 bg-[#F8FBF8] px-6 pb-6 pt-8 text-center shadow-2xl sm:px-9 sm:pb-8">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-[#036E35]" />
            <button type="button" onClick={close} aria-label="Fermer le message"
              className="absolute right-3 top-3 rounded-full p-2 text-[#315642] transition hover:bg-[#E8F1EB]"><X className="h-5 w-5" /></button>
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F1EB] text-[#036E35]">
              <Gift className="h-7 w-7" />
            </div>
            <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#036E35]">Un mot de votre équipe AgriCapital</p>
            <h2 id="client-seasonal-title" className="mt-3 text-2xl font-black leading-tight text-[#173D2A] sm:text-3xl">{active.title}</h2>
            <div className="mx-auto my-5 h-1 w-14 rounded-full bg-[#D5B15C]" />
            <p className="text-sm leading-7 text-[#40594A]">{active.message}</p>
            <p className="mt-5 text-xs font-bold tracking-wide text-[#036E35]">Merci de votre confiance.</p>
            <button type="button" onClick={close} className="mt-6 min-h-11 rounded-full bg-[#036E35] px-7 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-[#02572A]">Merci, continuer</button>
          </section>
        </div>
      )}
    </>
  );
}
