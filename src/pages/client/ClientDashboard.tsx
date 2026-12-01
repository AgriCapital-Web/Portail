import { lazy, Suspense, useState, useCallback, useMemo, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import logoWhiteBg from "@/assets/logo-white-bg.png";
import { formatCFA } from "@/utils/pricing";
import { 
  MapPin, Phone, Sprout, CreditCard, Wallet,
  ArrowRight, LogOut, CheckCircle, AlertTriangle, Clock,
  RefreshCw, TrendingUp, Leaf, ChevronRight, Zap, Target, Calendar, MessageCircle, Download
} from "lucide-react";
import { format, addDays } from "date-fns";
import { fr } from "date-fns/locale";
import { TransactionStatusWidget } from "@/components/client/TransactionStatusWidget";
const MapTab = lazy(() => import("@/components/plantation/tabs/MapTab").then((m) => ({ default: m.MapTab })));
import AccessCodePanel from "@/components/client/AccessCodePanel";
import PortalNotificationCenter from "@/components/client/PortalNotificationCenter";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const clientIsDemo = (client: any) => client?.demo === true || sessionStorage.getItem("agri_demo") === "1";

interface ClientDashboardProps {
  client: any;
  plantations: any[];
  paiements: any[];
  syncStatus?: string;
  lastSync?: Date | null;
  onPayment: (options?: { prefillAmount?: number; prefillType?: 'arriere' | 'solde_paiement_initial' }) => void;
  onPlantationHub: () => void;
  onLogout: () => void;
}


const ClientDashboard = ({ 
  client: initialClient, 
  plantations: initialPlantations, 
  paiements: initialPaiements, 
  syncStatus, lastSync,
  onPayment, onPlantationHub, onLogout 
}: ClientDashboardProps) => {

  const { toast } = useToast();
  const { permission, checkAndNotifyArrears } = usePushNotifications();
  const isDemo = clientIsDemo(initialClient);
  const [client, setClient] = useState(initialClient);
  const [plantations, setPlantations] = useState(initialPlantations);
  const [paiements, setPaiements] = useState(initialPaiements);
  const [refreshing, setRefreshing] = useState(false);
  const [commercialPhotoError, setCommercialPhotoError] = useState(false);
  const [clientPhotoError, setClientPhotoError] = useState(false);
  const [progressionReferences, setProgressionReferences] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await (supabase as any).from("referentiels_systeme").select("code,ordre").eq("categorie", "etape_plantation").eq("actif", true).order("ordre");
      if (active) setProgressionReferences(data || []);
    })();
    return () => { active = false; };
  }, []);
  const [showAccessSaved, setShowAccessSaved] = useState(false);

  useEffect(() => {
    setClient(initialClient);
    setPlantations(initialPlantations);
    setPaiements(initialPaiements);
  }, [initialClient, initialPlantations, initialPaiements]);

  useEffect(() => {
    if (permission === 'granted') checkAndNotifyArrears(plantations, client);
  }, [permission, plantations, client, checkAndNotifyArrears]);

  useEffect(() => {
    if (sessionStorage.getItem("agri_access_code_saved") === "1") {
      sessionStorage.removeItem("agri_access_code_saved");
      setShowAccessSaved(true);
    }
  }, []);

  const fmt = (m: number) => formatCFA(m);
  const customPayment = client?.paiement_personnalise?.actif ? client.paiement_personnalise : null;
  const beneficiaryClient = Boolean(client?.is_beneficiaire_particulier || client?.type_client === "beneficiaire_particulier") && !Boolean(client?.has_financial_subscriptions);
  const totalContract = Math.max(0, Number(client?.montant_total_contrat || 0));
  const totalPaid = (paiements || []).filter((p:any)=>p.statut==="valide").reduce((sum:number,p:any)=>sum+Number(p.montant_paye ?? p.montant ?? 0),0);
  const serverSettled = Boolean(client?.contrat_solde_at) || (totalContract > 0 && totalPaid >= totalContract);
  const [localSettled, setLocalSettled] = useState(() => {
    try { return sessionStorage.getItem("agri_contrat_solde_confirmed") === String(client?.id); } catch { return false; }
  });
  useEffect(() => {
    let pendingClient: string | null = null;
    try { pendingClient = sessionStorage.getItem("agri_contrat_solde_confirmed"); } catch { /* storage can be unavailable */ }
    if (pendingClient !== String(client?.id)) { setLocalSettled(false); return; }
    if (serverSettled) {
      try { sessionStorage.removeItem("agri_contrat_solde_confirmed"); } catch { /* storage can be unavailable */ }
      setLocalSettled(false);
    } else {
      setLocalSettled(true);
    }
  }, [client?.id, serverSettled]);
  const isSettled = !beneficiaryClient && (serverSettled || localSettled);
  const canPay = !beneficiaryClient && !isSettled && (Boolean(client?.offre_id) || Boolean(customPayment) || totalContract > 0);
  const validatedInitialPaid=(paiements||[]).filter((p:any)=>p.statut==="valide"&&p.type_paiement==="PI").reduce((s:number,p:any)=>s+Number(p.montant_paye||p.montant||0),0);
  const customInitialBalance=Number(customPayment?.paiement_initial?.solde ?? Math.max(0,Number(client?.paiement_initial_montant||0)-validatedInitialPaid));
  const financialClient = !beneficiaryClient && (Boolean(client?.offre_id) || Boolean(customPayment) || totalContract > 0);
  const customMonthly = customPayment?.mensualite?.active === true ? customPayment.mensualite : null;
  const paymentState = client?.paiement_etat || {};
  const paymentArrears = Math.max(0, Number(paymentState?.mensualite?.montant_arriere || 0));
  const paymentLateDays = Math.max(0, Number(paymentState?.mensualite?.jours_retard || 0));
  const totalHectares = plantations.length
    ? plantations.reduce((s: number, p: any) => s + Number(p.superficie_ha || 0), 0)
    : Number(client?.total_hectares || client?.parcelle?.surface_totale_ha || 0);
  const hectaresActifs = plantations.reduce((s: number, p: any) => s + (p.superficie_activee || 0), 0);

  const getInitials = (name: string) => name?.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2) || 'AC';
  const offreNom = isDemo ? 'Démonstration' : (client.offres?.nom || '—');

  const handlePayment = useCallback((options?: { prefillAmount?: number; prefillType?: 'arriere' | 'solde_paiement_initial' }) => {
    if (beneficiaryClient || isSettled || !canPay) {
      toast({ title: "Paiement indisponible", description: beneficiaryClient ? "Ce compte bénéficiaire ne dispose pas d’actions financières." : "Ce contrat est soldé ou ne permet pas de paiement." });
      return;
    }
    if (isDemo) {
      toast({ title: "Paiement indisponible en démonstration", description: "Aucun paiement réel ne peut être initié depuis ce mode." });
      return;
    }
    onPayment(options);
  }, [beneficiaryClient, isSettled, canPay, isDemo, onPayment, toast]);

  const handleRefresh = useCallback(async () => {
    if (isDemo) {
      toast({ title: "Mode démonstration", description: "Les données réelles du CRM ne sont pas utilisées dans cette démonstration." });
      return;
    }
    setRefreshing(true);
    try {
      const accessToken = sessionStorage.getItem("agri_portal_access_token");
      const { data, error } = await supabase.functions.invoke("client-portal-data", {
        body: { access_token: accessToken },
      });
      if (error) throw error;
      if (data?.success) {
        setClient(data.client); setPlantations(data.plantations); setPaiements(data.paiements);
        sessionStorage.setItem('agri_client', JSON.stringify(data.client));
        sessionStorage.setItem('agri_plantations', JSON.stringify(data.plantations));
        sessionStorage.setItem('agri_paiements', JSON.stringify(data.paiements));
        toast({ title: "✅ Données actualisées" });
      }
    } catch { toast({ variant: "destructive", title: "Erreur", description: "Impossible d'actualiser." }); }
    finally { setRefreshing(false); }
  }, [client.telephone, toast, isDemo]);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(180deg, #00643C 0%, #004d2e 28%, #f8f7f4 28.1%, #f8f7f4 100%)' }}>
      <Dialog open={showAccessSaved} onOpenChange={setShowAccessSaved}>
        <DialogContent className="max-w-sm text-center rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex flex-col items-center gap-3 text-lg">
              <span className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-primary" />
              </span>
              Code d'accès enregistré avec succès
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Merci de conserver votre code d'accès en lieu sûr pour vos futures connexions à votre espace client.
          </p>
          <Button className="w-full btn-brand" onClick={() => setShowAccessSaved(false)}>Continuer</Button>
        </DialogContent>
      </Dialog>
      {/* Header */}
      <header className="px-4 pt-4 pb-2 sticky top-0 z-50" style={{ background: 'linear-gradient(180deg, #00643C 0%, #004d2e 100%)' }}>
        <div className="container mx-auto flex flex-wrap items-center justify-between gap-2 w-full max-w-7xl">
          <div className="bg-white rounded-lg p-1 flex items-center justify-center"><img src={logoWhiteBg} alt="AgriCapital" className="h-10 sm:h-12 object-contain" /></div>
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <PortalNotificationCenter compact />
            <AccessCodePanel
              telephone={client?.telephone}
              email={client?.email}
              account={client?.id_unique || client?.telephone}
            />
            <Button variant="ghost" size="icon" disabled title="APK AgriCapital Client pas encore disponible" aria-label="Télécharger AgriCapital Client" className="h-9 w-9 text-[#F59E0B] opacity-100"><Download className="h-5 w-5 stroke-[2.8]" /></Button>
            <Button variant="ghost" size="icon" onClick={handleRefresh} disabled={refreshing} className="text-white hover:bg-white/15 h-9 w-9">
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </Button>
            <Button variant="ghost" size="icon" onClick={onLogout} className="text-white hover:bg-white/15 h-9 w-9"><LogOut className="h-4 w-4" /></Button>
          </div>
        </div>
      </header>

      <main className="client-page-content flex-1 container mx-auto px-3 min-[420px]:px-4 sm:px-5 lg:px-8 space-y-4 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-5 w-full max-w-[1400px] pb-8 lg:pb-12 pt-4 lg:pt-6 min-w-0">
        
        {/* Accès directs : plantation et paiement */}
        {(plantations.length > 0 || canPay) && (
          <div className="grid grid-cols-2 gap-3 lg:col-span-12">
            {plantations.length > 0 && (
              <Button
                type="button"
                onClick={onPlantationHub}
                variant="outline"
                className={`group h-[68px] w-full min-w-0 justify-center gap-2 rounded-2xl ${!canPay ? "col-span-2" : ""} border-[1.5px] border-[#F59E0B] bg-white px-2 text-[#00643C] shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#E58A00] hover:bg-[#FFF9EC] hover:shadow-md focus-visible:ring-2 focus-visible:ring-[#F59E0B] focus-visible:ring-offset-2`}
              >
                <Leaf className="h-5 w-5 shrink-0 text-[#087443]" />
                <span className="truncate text-sm font-extrabold sm:text-base">Ma plantation</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#D97706] transition-transform group-hover:translate-x-0.5" />
              </Button>
            )}
            {canPay && (
              <Button
                type="button"
                onClick={() => paymentArrears > 0
                  ? handlePayment({ prefillAmount: paymentArrears, prefillType: "arriere" })
                  : handlePayment()}
                className={`h-[68px] w-full min-w-0 justify-center gap-2 rounded-2xl ${plantations.length === 0 ? "col-span-2" : ""} border border-[#D99400] bg-gradient-to-r from-[#F7C64A] to-[#F0A51B] px-2 text-[#17432C] shadow-sm transition-all hover:-translate-y-0.5 hover:from-[#F2B92E] hover:to-[#E89A0D] hover:shadow-md focus-visible:ring-2 focus-visible:ring-[#D99400] focus-visible:ring-offset-2`}
              >
                <Wallet className="h-5 w-5 shrink-0 text-[#17432C]" />
                <span className="truncate text-sm font-extrabold sm:text-base">
                  {paymentLateDays > 0 || paymentArrears > 0 ? <><span className="sm:hidden">Rattraper</span><span className="hidden sm:inline">Rattraper mon retard</span></> : <><span className="sm:hidden">Avancer</span><span className="hidden sm:inline">Avancer mon solde</span></>}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Button>
            )}
          </div>
        )}

        {/* Profile Card */}
        <Card className="border-0 shadow-xl overflow-hidden rounded-2xl min-w-0 lg:col-span-5" style={{ background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl overflow-hidden border-2 border-gold/40 shadow-lg flex-shrink-0">
                {client.photo_profil_url && !clientPhotoError ? (
                  <img src={client.photo_profil_url} alt={client.nom_complet} className="h-full w-full object-contain" loading="lazy" decoding="async" onError={() => setClientPhotoError(true)} />
                ) : (
                  <div className="h-full w-full bg-white/20 flex items-center justify-center">
                    <span className="text-lg font-bold text-white">{getInitials(client.nom_complet)}</span>
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] text-white/80 uppercase tracking-wider">Bonjour,</p>
                <h2 className="text-base font-bold text-white truncate">{client.nom_complet}</h2>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <Badge className="text-[10px] px-2 py-0 bg-gold/20 border-gold/30 text-white">{offreNom}</Badge>
                  {isDemo && <Badge className="text-[10px] px-2 py-0 bg-white/10 border-white/20 text-white/80">Démonstration</Badge>}
                  <span className="text-[10px] text-white/70">{client.id_unique || '—'}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {isSettled && !beneficiaryClient && <Card className="lg:col-span-12 overflow-hidden rounded-2xl border-2 border-[#FFD700] bg-gradient-to-r from-[#0B6B46] via-[#08754B] to-[#0B6B46] text-white shadow-lg">
          <CardContent className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="min-w-0">
              <Badge className="agri-settled-badge mb-2 border border-[#FFD700] bg-[#FFD700] font-extrabold tracking-wide text-[#14532D]">CONTRAT SOLDÉ · AGRICAPITAL</Badge>
              <h2 className="text-xl font-black sm:text-2xl">Félicitations, {client.nom_complet} !</h2>
              <p className="mt-1 text-sm text-white/90">Votre contrat est entièrement réglé. Merci pour votre confiance et votre engagement avec AgriCapital.</p>
            </div>
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-[#FFD700] bg-white/10 text-3xl" aria-hidden="true">✓</span>
          </CardContent>
        </Card>}

        {customPayment && canPay && (
          <Card className="lg:col-span-7 border-[#CFE0D7] bg-white shadow-sm">
            <CardContent className="p-4 sm:p-5 text-[#24352D]">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Wallet className="h-5 w-5 text-primary" />
                    <p className="font-bold">Conditions de règlement personnalisées</p>
                    <Badge variant="outline" className="text-primary border-primary/30">Exception individuelle</Badge>
                  </div>
                  <p className="text-xs text-[#5F6D65] max-w-2xl">Cette configuration reste rattachée à l’offre {client.offres?.nom || client.offres?.formule_nom || '—'} sans créer d’offre spéciale.</p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <p className="text-xs text-[#5F6D65]">Solde du Paiement initial</p>
                  <p className="text-xl font-extrabold">{fmt(customInitialBalance)}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-4 text-sm">
                <div className="rounded-xl bg-[#F7F9F8] border border-[#E0E7E3] p-3"><p className="text-xs text-[#5F6D65]">Paiement initial déjà versé</p><p className="font-bold">{fmt(Number(customPayment.paiement_initial?.montant_verse || 0))}</p></div>
                <div className="rounded-xl bg-background/70 border p-3"><p className="text-xs text-[#5F6D65]">Mensualité</p><p className="font-bold">{customMonthly ? fmt(Number(customMonthly.montant || 0)) + ' × ' + customMonthly.nombre : 'Aucune'}</p></div>
                <div className="rounded-xl bg-background/70 border p-3"><p className="text-xs text-[#5F6D65]">Début mensualités</p><p className="font-bold">{customMonthly?.date_debut ? format(new Date(customMonthly.date_debut), 'dd/MM/yyyy') : '—'}</p></div>
              </div>
              {financialClient && customInitialBalance > 0 && (
                <Button className="mt-4" size="sm" onClick={() => handlePayment({ prefillAmount: customInitialBalance, prefillType: 'solde_paiement_initial' })}>Payer le solde du Paiement initial — {fmt(customInitialBalance)}</Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2 lg:col-span-7">
          {[
            { icon: Sprout, value: plantations.length, label: "Plantation(s)", color: "text-green-400" },
            { icon: MapPin, value: totalHectares, label: "Hectare(s)", color: "text-gold" },
            { icon: CheckCircle, value: hectaresActifs, label: "Ha. actifs", color: "text-blue-400" }
          ].map((stat, i) => (
            <Card key={i} className="border border-[#DDE5E0] bg-white shadow-sm rounded-2xl">
              <CardContent className="p-3 text-center">
                <stat.icon className={`h-5 w-5 mx-auto mb-1 ${stat.color}`} />
                <p className="text-xl font-bold text-[#24352D]">{stat.label.includes("Hectare") || stat.label.includes("Ha.") ? Number(stat.value || 0).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2}) : stat.value}</p>
                <p className="text-[10px] font-medium text-[#5F6D65]">{stat.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Situation de paiement : uniquement pour les clients financiers */}
        {canPay && <Card className="card-brand rounded-2xl shadow-md lg:col-span-12">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div><p className="text-xs text-muted-foreground uppercase tracking-wide">Situation</p>
              <p className="text-xl font-black">{paymentLateDays > 0 || paymentArrears > 0 ? "🔴 " + paymentLateDays + " jour(s) d’arriéré" : "🟢 0 jour d’arriéré"}</p></div>
              <CheckCircle className="h-6 w-6 text-primary" />
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl bg-muted/30 p-3"><p className="text-[10px] text-muted-foreground">Montant arriéré</p><p className="text-lg font-black">{fmt(paymentArrears)}</p></div>
              <div className="rounded-xl bg-muted/30 p-3"><p className="text-[10px] text-muted-foreground">Jours d’arriéré</p><p className="text-lg font-black">{paymentLateDays}</p></div>
              <div className="rounded-xl bg-muted/30 p-3"><p className="text-[10px] text-muted-foreground">Prochaine échéance</p><p className="font-bold">{client?.prochaine_echeance ? format(new Date(client.prochaine_echeance), "dd/MM/yyyy", { locale: fr }) : "—"}</p></div>
              <div className="rounded-xl bg-muted/30 p-3"><p className="text-[10px] text-muted-foreground">Montant de l’échéance</p><p className="font-bold">{Number(paymentState?.mensualite?.montant_a_payer || paymentState?.mensualite?.montant || 0) > 0 ? fmt(Number(paymentState?.mensualite?.montant_a_payer || paymentState?.mensualite?.montant || 0)) : "—"}</p></div>
            </div>
          </CardContent>        </Card>}

        {(() => {
          const mapAsset = plantations.find((p: any) => Number(p.latitude || p.localisation_gps_lat) && Number(p.longitude || p.localisation_gps_lng))
            || (Number(client?.parcelle?.localisation_gps_lat) && Number(client?.parcelle?.localisation_gps_lng) ? {
              ...client.parcelle,
              id_unique: client.parcelle.id_unique || "Parcelle",
              nom_plantation: client.parcelle.nom || "Parcelle agricole",
              superficie_ha: client.parcelle.surface_totale_ha,
              latitude: client.parcelle.localisation_gps_lat,
              longitude: client.parcelle.localisation_gps_lng,
            } : null);
          return mapAsset ? (
            <Card className="rounded-2xl shadow-sm lg:col-span-12 overflow-hidden">
              <CardContent className="p-0">
                <div className="p-4"><p className="text-[10px] uppercase tracking-wide text-muted-foreground">Carte</p><p className="font-bold">Localisation de votre actif agricole</p></div>
                <Suspense fallback={<div className="min-h-48 p-6 text-sm text-muted-foreground">Chargement de la carte…</div>}><MapTab plantation={mapAsset} /></Suspense>
              </CardContent>
            </Card>
          ) : null;
        })()}

        {client?.technique_progression?.length > 0 && (() => {
          const normalizeStep = (value:any) => String(value || "").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/[ -]+/g, "_");
          const order = new Map(progressionReferences.map((r:any) => [r.code, Number(r.ordre)]));
          const progression = [...client.technique_progression].sort((a:any, b:any) => {
            const ao = order.get(a.key ?? a.code ?? a.type);
            const bo = order.get(b.key ?? b.code ?? b.type);
            if (ao != null && bo != null) return ao - bo;
            if (ao != null) return -1;
            if (bo != null) return 1;
            return 0;
          });
          const completed = progression.filter((e:any) => e.statut === "termine").length;
          const pct = progression.length ? Math.round(completed / progression.length * 100) : 0;
          const phaseFor = (step:any) => {
            const key = normalizeStep((step.key ?? step.code ?? step.type ?? "") + "_" + (step.label ?? ""));
            if (/defrich|nettoy|piquet|trouaison|validation_parcelle|prepar|terrain/.test(key)) return "preparation";
            if (/mise_en_terre|remplacement|plant|installation/.test(key)) return "installation";
            if (/entretien|fertilis|desherb|sarcl|traitement|suivi/.test(key)) return "entretien";
            if (/production|recolt|regime/.test(key)) return "production";
            return "finalisation";
          };
          const phases = [
            { id:"preparation", title:"Préparation du terrain", color:"#D97706", tint:"bg-amber-50 text-amber-700 border-amber-200" },
            { id:"installation", title:"Mise en place des plants", color:"#16834D", tint:"bg-emerald-50 text-emerald-700 border-emerald-200" },
            { id:"entretien", title:"Entretien et suivi", color:"#0E7490", tint:"bg-cyan-50 text-cyan-700 border-cyan-200" },
            { id:"production", title:"Production et récolte", color:"#7C3AED", tint:"bg-violet-50 text-violet-700 border-violet-200" },
            { id:"finalisation", title:"Finalisation", color:"#64748B", tint:"bg-slate-50 text-slate-700 border-slate-200" },
          ].map(phase => {
            const steps = progression.filter((step:any) => phaseFor(step) === phase.id);
            return { ...phase, steps, done:steps.filter((step:any) => step.statut === "termine").length };
          }).filter(phase => phase.steps.length);
          const nextStep = progression.find((step:any) => step.statut !== "termine");
          const formatStepDate = (value:any) => {
            if (!value) return null;
            const date = new Date(value);
            return Number.isNaN(date.getTime()) ? null : format(date, "dd/MM/yyyy", { locale: fr });
          };
          return (
            <Card className="rounded-2xl shadow-sm lg:col-span-12 border-[#DDE5E0] overflow-hidden">
              <CardContent className="p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[#16834D] font-bold">Suivi technique</p>
                    <h3 className="mt-1 font-bold text-base sm:text-lg text-[#24352D]">Progression réelle de votre plantation</h3>
                    <p className="mt-1 text-xs text-[#68766E]">Les travaux sont organisés par grandes phases.</p>
                  </div>
                  <div className="shrink-0 rounded-xl bg-[#EAF5EE] px-3 py-2 text-right">
                    <p className="text-xl font-extrabold leading-none tabular-nums text-[#087443]">{completed}/{progression.length}</p>
                    <p className="mt-1 text-[10px] font-semibold text-[#426453]">étapes terminées</p>
                  </div>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#E8EEE9]">
                  <div className="h-full rounded-full bg-[#16834D] transition-all" style={{ width: pct + "%" }} />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#68766E]">
                  <span>Avancement global</span><span className="font-bold text-[#087443]">{pct}%</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                  {phases.map(phase => (
                    <div key={phase.id} className="min-w-0 rounded-xl border border-[#E2E9E4] bg-[#FAFCFA] p-3">
                      <div className="mb-2 h-1.5 rounded-full bg-[#E8EEE9] overflow-hidden"><div className="h-full rounded-full" style={{ width:(phase.steps.length ? phase.done / phase.steps.length * 100 : 0) + "%", backgroundColor:phase.color }} /></div>
                      <p className="text-[11px] font-bold leading-snug text-[#35463E]">{phase.title}</p>
                      <p className="mt-1 text-[10px] text-[#68766E]">{phase.done}/{phase.steps.length} terminées</p>
                    </div>
                  ))}
                </div>
                {nextStep && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#F1D9A8] bg-[#FFFAEF] p-3">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#B7791F]" />
                    <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wide text-[#9A6417]">Prochaine étape</p><p className="text-xs font-semibold text-[#59431E]">{nextStep.label}</p></div>
                  </div>
                )}
                <div className="space-y-2">
                  {phases.map((phase,index) => (
                    <details key={phase.id} open={phase.steps.some((step:any) => step === nextStep) || (!nextStep && index === phases.length - 1)} className="group rounded-xl border border-[#E2E9E4] bg-white">
                      <summary className="flex cursor-pointer list-none items-center gap-3 p-3 [&::-webkit-details-marker]:hidden">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor:phase.color }} />
                        <span className="min-w-0 flex-1 text-xs font-bold text-[#35463E]">{phase.title}</span>
                        <span className="shrink-0 text-[10px] font-semibold text-[#68766E]">{phase.done}/{phase.steps.length}</span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-[#78857E] transition-transform group-open:rotate-90" />
                      </summary>
                      <div className="space-y-2 border-t border-[#EEF2EF] px-3 py-3">
                        {phase.steps.map((step:any) => {
                          const done = step.statut === "termine";
                          const inProgress = step.statut === "en_cours";
                          const dateLabel = formatStepDate(step.date);
                          return (
                            <div key={step.key ?? step.code ?? step.label} className="flex min-w-0 items-start gap-2.5 rounded-lg bg-[#F8FAF8] p-2.5">
                              <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${done ? "bg-[#16834D] text-white" : inProgress ? "bg-amber-100 text-amber-700" : "bg-[#E9EEEA] text-[#78857E]"}`}>
                                {done ? <CheckCircle className="h-3.5 w-3.5" /> : inProgress ? <Clock className="h-3.5 w-3.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-[#35463E]">{step.label}</p>
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-[#78857E]">
                                  <span>{done ? "Terminée" : inProgress ? "En cours" : "À venir"}</span>
                                  {dateLabel && <span>· {dateLabel}</span>}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </details>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })()}

        {financialClient && <div className="lg:col-span-12"><TransactionStatusWidget paiements={paiements} limit={5} /></div>}

        {/* Promotion active */}
        {client.promotion_active && (
          <Card className="rounded-2xl shadow-md border-0 overflow-hidden lg:col-span-6" style={{ background: 'linear-gradient(120deg, #E89C31 0%, #B97A0E 100%)' }}>
            <CardContent className="p-4 text-white">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Zap className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] uppercase tracking-wider opacity-80">Promotion active</p>
                  <p className="font-bold text-sm truncate">{client.promotion_active.nom}</p>
                  <p className="text-xs opacity-90">
                    {client.promotion_active.pourcentage_reduction > 0 
                      ? `-${client.promotion_active.pourcentage_reduction}% sur ${client.promotion_active.cible || 'votre offre'}`
                      : `-${fmt(client.promotion_active.montant_fixe_reduction || 0)} de réduction`}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Contact commercial et WhatsApp : côte à côte dès que l'écran le permet */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0 lg:col-span-12">
          {client?.commercial && (
            <Card className="card-brand-subtle rounded-2xl shadow-sm h-full">
              <CardContent className="p-4 sm:p-5 h-full min-w-0">
                <div className="flex items-center gap-3">
                  <div className="relative h-24 w-24 sm:h-28 sm:w-28 rounded-full bg-[#E6F2EC] shrink-0 border-2 border-gold/40 shadow-sm overflow-hidden">
                    {(client.commercial.photo_url || client.commercial.photo) && !commercialPhotoError ? (
                      <>
                        <img src={client.commercial.photo_url || client.commercial.photo} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover object-center blur-md opacity-60" loading="lazy" decoding="async" />
                        <img src={client.commercial.photo_url || client.commercial.photo} alt={client.commercial.nom} className="absolute inset-0 h-full w-full rounded-full object-contain object-center" loading="lazy" decoding="async" onError={() => setCommercialPhotoError(true)} />
                      </>
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center text-base font-bold text-primary">{getInitials(client.commercial.nom)}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">{client.commercial.fonction || "Votre contact commercial"}</p>
                    <p className="font-bold text-base break-words">{client.commercial.nom}</p>
                    {client.commercial.telephone && (
                      <a href={`tel:${client.commercial.telephone}`} className="text-sm text-primary font-semibold hover:underline inline-flex items-center gap-1 mt-2">
                        <Phone className="h-3 w-3" /> {client.commercial.telephone}
                      </a>
                    )}
                  </div>
                </div>
                {client.numero_contrat && (
                  <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between text-[10px] text-muted-foreground">
                    <span>Contrat</span>
                    <span className="font-mono font-bold text-foreground">{client.numero_contrat}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card className="rounded-2xl shadow-sm border border-[#CDEBDD] bg-white h-full">
            <CardContent className="p-4 h-full flex flex-col justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="h-12 w-12 rounded-2xl bg-[#25D366]/10 text-[#128C7E] flex items-center justify-center shrink-0">
                  <MessageCircle className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Une question ? Un projet ?</p>
                  <p className="text-[clamp(1rem,2.5vw,1.125rem)] leading-snug font-bold text-[#24352D]">Contacter par WhatsApp</p>
                  <p className="mt-2 text-[clamp(0.9rem,2.2vw,1rem)] leading-relaxed text-[#5F6D65] break-words">Échangez directement avec {client?.commercial?.nom || "votre contact AgriCapital"} pour obtenir des informations ou être accompagné.</p>
                </div>
              </div>
              <a
                href={(() => { const raw = String(client?.commercial?.whatsapp || client?.commercial?.telephone || "").replace(/[^0-9]/g, ""); const number = raw.startsWith("225") ? raw : `225${raw}`; return number ? `https://wa.me/${number}?text=${encodeURIComponent(`Bonjour ${client?.commercial?.nom || ""}, je vous contacte depuis le portail AgriCapital.`)}` : "https://www.agricapital.ci/contact"; })()}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-base leading-snug font-bold text-white transition-colors hover:bg-[#1DA851] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#128C7E] focus-visible:ring-offset-2"
              >
                <MessageCircle className="h-4 w-4" /> Ouvrir WhatsApp
              </a>
            </CardContent>
          </Card>
        </div>

        {/* Contact */}
        <Card className="card-brand-green rounded-2xl shadow-none lg:col-span-12">
          <CardContent className="p-4 text-center">
            <div className="bg-white rounded-lg p-2 inline-flex"><img src={logoWhiteBg} alt="AgriCapital" className="h-12 sm:h-14 mx-auto object-contain" /></div>
            <p className="text-xs text-muted-foreground mb-1.5">Assistance AgriCapital</p>
            {client?.portal_config?.contact_telephone && <a href={`tel:${client.portal_config.contact_telephone}`} className="inline-flex items-center gap-2 text-primary font-bold hover:underline text-sm">
              <Phone className="h-4 w-4" /> {client.portal_config.contact_telephone}
            </a>}
          </CardContent>
        </Card>
      </main>

      <footer className="border-t bg-card py-3">
        <p className="text-[10px] text-muted-foreground text-center">© {new Date().getFullYear()} AgriCapital · Portail Client</p>
      </footer>
    </div>
  );
};

export default ClientDashboard;
