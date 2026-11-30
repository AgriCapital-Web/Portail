import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Check, Circle, Loader2, Sprout, Tractor, Leaf, PackageCheck } from "lucide-react";
import { usePortalReferences } from "@/hooks/usePortalReferences";

const normalize = (value: any) => String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[ -]+/g, "_");
const normalizeStatus = (value: any) => {
  const s = normalize(value);
  if (["termine","terminee","valide","validee","realise","realisee","acheve","achevee","complete","complet"].includes(s)) return "termine";
  if (["en_cours","encours","demarre","demarree"].includes(s)) return "en_cours";
  return "pending";
};
const categoryFor = (code: string, label: string) => {
  const value = normalize(code + "_" + label);
  if (/defrich|nettoy|debrouss|piquet|trouaison|prepar|amenag|terrain/.test(value)) return "preparation";
  if (/mise_en_terre|plant|semis|repiqu|installation/.test(value)) return "installation";
  if (/entretien|desherb|sarcl|fertilis|engrais|traitement|phytosan|suivi|visite|taille|intrant/.test(value)) return "entretien";
  if (/recolt|production|regime|cueillette/.test(value)) return "production";
  return "complement";
};
const categories = [
  { id: "preparation", label: "Préparation du terrain", short: "Préparation", icon: Tractor, color: "#D97706" },
  { id: "installation", label: "Mise en place des plants", short: "Mise en place", icon: Sprout, color: "#16834D" },
  { id: "entretien", label: "Entretien et suivi", short: "Entretien", icon: Leaf, color: "#0E7490" },
  { id: "production", label: "Production et récolte", short: "Production", icon: PackageCheck, color: "#7C3AED" },
  { id: "complement", label: "Autres interventions", short: "Autres", icon: Check, color: "#64748B" },
];

export const ProgressionTab = ({ plantation, client }: { plantation: any; client: any }) => {
  const isDemo = client?.demo === true || sessionStorage.getItem("agri_demo") === "1";
  const { data: crmReferences = [], isLoading: loading, error } = usePortalReferences("etape_plantation", !isDemo);
  const selectedSubscription = plantation?.acquisition_id
    ? (client?.financial_subscriptions || []).find((subscription: any) => subscription.id === plantation.acquisition_id)
    : null;
  const offerFamily = String(selectedSubscription?.famille_offre || selectedSubscription?.formule_code || plantation?.formule_code || client?.famille_offre || client?.formule_code || "").toUpperCase();
  const managedLandPreparation = offerFamily.startsWith("PALMINVEST") || offerFamily.startsWith("TERRAPALM");
  const allReferences = isDemo
    ? (plantation?.etapes || []).map((step: any, index: number) => ({ code: step.key || step.type, libelle: step.label, ordre: index, metadata: {} }))
    : crmReferences;
  const references = allReferences.filter((ref: any) => !["defrichage", "nettoyage"].includes(String(ref.code || "")) || managedLandPreparation);
  const source: any[] = plantation?.etapes?.length ? plantation.etapes : plantation?.interventions || [];
  const etapes = useMemo(() => references.map((ref: any) => {
    const aliases = ref.code === "mise_en_terre" ? ["mise_en_terre", "planting"] : [ref.code];
    const matches = source.filter((x: any) => aliases.includes(String(x.type || x.key || x.type_intervention)));
    const found = matches.find((x: any) => normalizeStatus(x.statut) === "termine") || matches.find((x: any) => normalizeStatus(x.statut) === "en_cours") || matches[0];
    return { ...ref, optional: Boolean(ref.metadata?.optional), statut: normalizeStatus(found?.statut), date: found?.date_realisation || found?.date_intervention || found?.date, commentaire: found?.commentaire || found?.observations };
  }), [references, source]);
  const required = etapes.filter(e => !e.optional);
  const completed = required.filter(e => e.statut === "termine").length;
  const pct = required.length ? Math.round(completed / required.length * 100) : 0;
  const firstPending = etapes.findIndex(e => e.statut !== "termine");
  const grouped = categories.map(category => {
    const steps = etapes.filter((step: any) => categoryFor(step.code, step.libelle) === category.id);
    const requiredSteps = steps.filter((step: any) => !step.optional);
    const done = requiredSteps.filter((step: any) => step.statut === "termine").length;
    return { ...category, steps, done, total: requiredSteps.length, pct: requiredSteps.length ? Math.round(done / requiredSteps.length * 100) : 0, active: steps.some((step: any) => step.statut === "en_cours") };
  }).filter(group => group.steps.length > 0);

  if (loading) return <div className="flex min-h-[220px] items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>;
  if (error || references.length === 0) return <p className="py-8 text-sm text-muted-foreground">Étapes techniques indisponibles pour le moment.</p>;

  return <div className="space-y-3">
    <Card className="card-brand rounded-2xl"><CardContent className="p-3 sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0"><p className="text-sm font-semibold">Avancement global</p><p className="mt-1 text-xs text-muted-foreground">{completed} étape(s) réalisée(s) sur {required.length}</p></div>
        <div className="shrink-0 text-right"><span className="text-2xl font-extrabold tabular-nums text-primary">{pct}%</span></div>
      </div>
      <Progress value={pct} className="mt-3 h-2.5" />
      <p className="mt-2 text-[11px] text-muted-foreground">Calculé à partir des travaux validés et enregistrés dans le suivi technique.</p>
    </CardContent></Card>

    <div className="grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-4">
      {grouped.map(group => {
        const Icon = group.icon;
        return <Card key={group.id} className="rounded-xl border bg-card shadow-sm">
          <CardContent className="flex min-w-0 items-center gap-2 p-3">
            <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(${group.color} ${group.pct * 3.6}deg, #E8ECE9 0deg)` }}>
              <div className="grid h-8 w-8 place-items-center rounded-full bg-card"><Icon className="h-4 w-4" style={{ color: group.color }} /></div>
            </div>
            <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{group.short}</p><p className="mt-0.5 text-[11px] text-muted-foreground">{group.done}/{group.total} · {group.pct}%</p></div>
          </CardContent>
        </Card>;
      })}
    </div>

    <Card className="rounded-2xl"><CardContent className="p-3 sm:p-4">
      <div className="mb-3"><p className="text-sm font-bold">Détail des travaux</p><p className="text-xs text-muted-foreground">Les opérations sont regroupées par grandes phases.</p></div>
      <div className="space-y-2">
        {grouped.map((group, index) => {
          const Icon = group.icon;
          return <details key={group.id} open={group.active || group.steps.some((step: any, i: number) => etapes.indexOf(step) === firstPending) || (index === 0 && firstPending < 0)} className="group overflow-hidden rounded-xl border bg-background">
            <summary className="flex cursor-pointer list-none items-center gap-3 p-3 [&::-webkit-details-marker]:hidden">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg" style={{ backgroundColor: group.color + "18", color: group.color }}><Icon className="h-4 w-4" /></div>
              <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold sm:text-sm">{group.label}</p><p className="text-[11px] text-muted-foreground">{group.done}/{group.total} opérations terminées</p></div>
              <span className="shrink-0 text-sm font-bold tabular-nums" style={{ color: group.color }}>{group.pct}%</span>
            </summary>
            <div className="space-y-2 border-t px-3 py-3">
              <Progress value={group.pct} className="h-1.5" />
              {group.steps.map((step: any) => {
                const globalIndex = etapes.indexOf(step);
                const done = step.statut === "termine", inProgress = step.statut === "en_cours";
                return <div key={step.code} className="flex min-w-0 items-start gap-2 rounded-lg bg-muted/35 p-2.5">
                  <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${done ? "bg-primary text-white" : inProgress ? "bg-amber-100 text-amber-700" : "bg-muted text-muted-foreground"}`}>
                    {done ? <Check className="h-3 w-3" /> : inProgress ? <Loader2 className="h-3 w-3 animate-spin" /> : <Circle className="h-2.5 w-2.5" />}
                  </span>
                  <div className="min-w-0 flex-1"><p className="text-xs font-medium leading-snug">{step.libelle}</p>
                    {step.date && <p className="mt-1 text-[11px] text-muted-foreground">{new Date(step.date).toLocaleDateString("fr-FR")}</p>}
                    {step.commentaire && <p className="mt-1 break-words text-[11px] leading-relaxed text-muted-foreground">{step.commentaire}</p>}
                    {globalIndex === firstPending && <Badge variant="outline" className="mt-1.5 border-primary/25 bg-primary/5 text-[10px] text-primary">Prochaine étape</Badge>}
                  </div>
                  <span className="shrink-0 text-[10px] font-semibold text-muted-foreground">{done ? "Terminée" : inProgress ? "En cours" : "À venir"}</span>
                </div>;
              })}
            </div>
          </details>;
        })}
      </div>
    </CardContent></Card>
  </div>;
};
