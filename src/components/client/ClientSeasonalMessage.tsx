import { useEffect, useMemo, useState } from "react";
import { Gift, Sparkles, X } from "lucide-react";
import brandLogo from "@/assets/logo-agricapital-v2.png";

type Campaign = { id: string; title: string; message: string; from: string; until: string; };
const campaigns: Campaign[] = [
  { id: "year-end-2026", title: "Merci pour votre confiance", message: "À l’approche de la nouvelle année, toute l’équipe AgriCapital tient à vous remercier de la confiance que vous lui accordez. Votre projet agricole compte. Nous restons mobilisés à vos côtés pour assurer son suivi avec sérieux, attention et continuité. Nous vous souhaitons, ainsi qu’à vos proches, une année paisible et pleine de belles avancées.", from: "2026-12-26", until: "2027-01-01" },
  { id: "new-year-2027", title: "Belle et heureuse année 2027", message: "Chers clients, recevez nos meilleurs vœux de santé, de paix et de réussite. Merci de faire confiance à AgriCapital pour votre projet agricole. Que cette nouvelle année soit marquée par des avancées concrètes, un suivi attentif et de belles perspectives pour votre plantation et votre famille.", from: "2027-01-01", until: "2027-01-04" },
  { id: "womens-day", title: "Hommage aux femmes", message: "En cette Journée internationale des droits des femmes, AgriCapital salue toutes les femmes qui entreprennent, travaillent, transmettent et contribuent à la vie de nos familles et de nos communautés. Nous vous souhaitons une belle journée.", from: "2027-03-08", until: "2027-03-09" },
  { id: "africa-day", title: "Journée de l’Afrique", message: "En cette Journée de l’Afrique, nous célébrons les talents, les cultures et les initiatives qui font avancer notre continent. Merci de contribuer, à votre échelle, à cette dynamique. Toute l’équipe AgriCapital vous souhaite une belle journée.", from: "2027-05-25", until: "2027-05-26" },
  { id: "environment-day", title: "Journée mondiale de l’environnement", message: "La terre et ses ressources sont précieuses. En cette Journée mondiale de l’environnement, AgriCapital vous adresse ses pensées et vous remercie de prendre part à des projets agricoles qui s’inscrivent dans la durée.", from: "2027-06-05", until: "2027-06-06" },
  { id: "childrens-day", title: "Journée de l’enfant africain", message: "L’avenir de nos familles et de nos communautés se construit aussi en pensant aux enfants. AgriCapital vous souhaite une belle Journée de l’enfant africain, placée sous le signe de l’espoir et des possibilités.", from: "2027-06-16", until: "2027-06-17" },
  { id: "music-day", title: "Bonne fête de la Musique", message: "La musique rassemble et fait vivre nos cultures. Toute l’équipe AgriCapital vous souhaite une belle fête de la Musique, riche en joie et en partage.", from: "2027-06-21", until: "2027-06-22" },
  { id: "labour-day", title: "Bonne fête du Travail", message: "En cette journée dédiée au travail, nous saluons votre engagement et celui de toutes les personnes qui contribuent, chaque jour, à faire avancer leurs projets. Merci de cheminer avec AgriCapital. Excellente fête du Travail à vous et à vos proches.", from: "2027-05-01", until: "2027-05-02" },
  { id: "assumption", title: "Bonne fête de l’Assomption", message: "AgriCapital souhaite une belle fête de l’Assomption à tous les clients et à toutes les familles qui la célèbrent. Que cette journée vous apporte paix et sérénité.", from: "2027-08-15", until: "2027-08-16" },
  { id: "independence-day", title: "Bonne fête de l’Indépendance", message: "À l’occasion de la fête nationale de la Côte d’Ivoire, AgriCapital vous adresse ses meilleurs vœux. Que cette journée soit placée sous le signe de la paix, de l’unité et de l’espérance. Merci de faire partie de notre communauté de clients.", from: "2027-08-07", until: "2027-08-08" },
  { id: "peace-day", title: "Journée nationale de la Paix", message: "La paix, le respect et la solidarité sont essentiels à la vie de nos communautés. AgriCapital vous souhaite une belle Journée nationale de la Paix en Côte d’Ivoire.", from: "2027-11-15", until: "2027-11-16" },
  { id: "all-saints", title: "Toussaint", message: "En cette journée de la Toussaint, AgriCapital adresse ses pensées respectueuses à toutes les familles qui se recueillent et honorent la mémoire de leurs proches.", from: "2027-11-01", until: "2027-11-02" },
  { id: "christmas", title: "Joyeux Noël", message: "En cette fête de Noël, toute l’équipe AgriCapital vous adresse, ainsi qu’à votre famille, ses pensées les plus chaleureuses. Que cette période vous apporte paix, joie et sérénité. Merci pour votre confiance et pour le chemin parcouru ensemble.", from: "2027-12-24", until: "2027-12-27" },
];

const utcDate = (year: number, month: number, day: number) => new Date(Date.UTC(year, month - 1, day));
const dateKey = (date: Date) => date.toISOString().slice(0, 10);
const shiftDays = (date: Date, amount: number) => { const next = new Date(date); next.setUTCDate(next.getUTCDate() + amount); return next; };
function movableCampaigns(year: number): Campaign[] {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const easter = utcDate(year, Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1);
  const range = (id: string, title: string, message: string, start: Date, end: Date): Campaign =>
    ({ id, title, message, from: dateKey(start), until: dateKey(shiftDays(end, 1)) });
  const results: Campaign[] = [
    range("good-friday", "Vendredi saint", "En cette journée de recueillement, AgriCapital adresse ses pensées respectueuses à ses clients et à toutes les familles qui l’observent. Que la paix vous accompagne.", shiftDays(easter, -2), shiftDays(easter, -2)),
    range("easter", "Joyeuses fêtes de Pâques", "Que Pâques soit pour vous et vos proches un temps d’espérance, de paix et de renouveau. Toute l’équipe AgriCapital vous souhaite de belles fêtes.", shiftDays(easter, -1), shiftDays(easter, 1)),
    range("ascension", "Bonne fête de l’Ascension", "AgriCapital souhaite une belle fête de l’Ascension à tous ses clients et à leurs familles qui la célèbrent. Paix et sérénité à chacun.", shiftDays(easter, 39), shiftDays(easter, 39)),
    range("pentecost", "Bonne fête de Pentecôte", "Que cette fête soit un moment de paix, de fraternité et de partage pour vous et vos proches. Bonne Pentecôte.", shiftDays(easter, 49), shiftDays(easter, 50)),
  ];
  const hijri = (month: number, day: number) => {
    try {
      for (let date = utcDate(year, 1, 1); date <= utcDate(year, 12, 31); date = shiftDays(date, 1)) {
        const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { timeZone: "Africa/Abidjan", month: "numeric", day: "numeric" }).formatToParts(date);
        const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
        if (Number(values.month) === month && Number(values.day) === day) return date;
      }
    } catch { /* Calendar not available in this browser. */ }
    return null;
  };
  const ramadan = hijri(9, 1), shawwal = hijri(10, 1), tabaski = hijri(12, 10);
  if (ramadan && shawwal) results.push(
    range("ramadan", "Ramadan Moubarak", "En ce mois de Ramadan, AgriCapital adresse à ses clients musulmans et à leurs familles ses vœux de foi, de patience, de solidarité et de paix. Que ce mois vous apporte sérénité et bénédictions.", ramadan, shiftDays(shawwal, -1)),
    range("eid-al-fitr", "Bonne fête de l’Aïd el-Fitr", "À l’occasion de l’Aïd el-Fitr, toute l’équipe AgriCapital souhaite une excellente fête à ses clients musulmans et à leurs proches. Paix, partage et fraternité à toutes les familles.", shiftDays(shawwal, -1), shiftDays(shawwal, 1)),
  );
  if (tabaski) results.push(range("eid-al-adha", "Bonne fête de la Tabaski", "À l’occasion de la Tabaski, AgriCapital adresse à ses clients et à leurs familles ses meilleurs vœux de paix, de partage et de solidarité.", shiftDays(tabaski, -1), shiftDays(tabaski, 1)));
  return results;
}

const localDate = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Abidjan", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

export default function ClientSeasonalMessage() {
  const active = useMemo(() => {
    const today = localDate();
    const year = Number(today.slice(0, 4));
    return [...campaigns, ...movableCampaigns(year)].find((item) => today >= item.from && today < item.until) ?? null;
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
            <div className="mx-auto mt-[58px] mb-5 flex min-h-14 w-full items-center justify-center">
              <img src={brandLogo} alt="AgriCapital" className="h-14 max-w-[190px] object-contain" />
            </div>
            <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#036E35]">Un mot de votre équipe AgriCapital</p>
            <h2 id="client-seasonal-title" className="mt-3 text-2xl font-black leading-tight text-[#173D2A] sm:text-3xl">{active.title}</h2>
            <div className="mx-auto my-5 h-1 w-14 rounded-full bg-[#D5B15C]" />
            <p className="mt-2 text-sm leading-7 text-[#40594A]">{active.message}</p>
            <p className="mt-8 text-xs font-bold tracking-wide text-[#036E35]">Merci de votre confiance.</p>
            <button type="button" onClick={close} className="mt-6 min-h-11 rounded-full bg-[#036E35] px-7 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-[#02572A]">Merci, continuer</button>
          </section>
        </div>
      )}
    </>
  );
}
