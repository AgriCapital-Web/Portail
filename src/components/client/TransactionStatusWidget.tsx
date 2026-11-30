import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, XCircle, RotateCcw, Ban, Receipt, ArrowDownLeft } from "lucide-react";
import { formatCFA } from "@/utils/pricing";
import { getPaymentTypeShortLabel } from "@/utils/paymentLabels";

interface TransactionStatusWidgetProps { paiements: any[]; limit?: number; }

const STATUS_META: Record<string,{label:string;icon:any;cls:string;surface:string}> = {
  en_attente:{label:"En attente",icon:Clock,cls:"text-amber-700 border-amber-200 bg-amber-50",surface:"bg-amber-50 text-amber-700"},
  valide:{label:"Payée",icon:CheckCircle2,cls:"text-emerald-700 border-emerald-200 bg-emerald-50",surface:"bg-emerald-50 text-emerald-700"},
  echoue:{label:"Échouée",icon:XCircle,cls:"text-red-700 border-red-200 bg-red-50",surface:"bg-red-50 text-red-700"},
  rembourse:{label:"Remboursée",icon:RotateCcw,cls:"text-blue-700 border-blue-200 bg-blue-50",surface:"bg-blue-50 text-blue-700"},
  annule:{label:"Annulée",icon:Ban,cls:"text-slate-700 border-slate-200 bg-slate-50",surface:"bg-slate-50 text-slate-700"},
};

const formatTransactionDate = (value:any) => {
  if (!value) return "Date non renseignée";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date non renseignée";
  return date.toLocaleDateString("fr-FR",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
};

export const TransactionStatusWidget = ({paiements,limit=5}:TransactionStatusWidgetProps) => {
  const recent=[...(paiements||[])].filter((p:any)=>p.statut==="valide").sort((a,b)=>new Date(b.date_paiement||b.created_at||0).getTime()-new Date(a.date_paiement||a.created_at||0).getTime()).slice(0,limit);
  if(!recent.length) return null;
  const totalRecent = recent.reduce((sum:number,p:any)=>sum+Number(p.montant_paye||p.montant||0),0);
  return (
    <Card className="rounded-2xl border border-[#DDE5E0] bg-white shadow-sm overflow-hidden">
      <CardContent className="p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EAF5EE] text-[#087443]"><Receipt className="h-5 w-5"/></span>
            <div className="min-w-0"><h3 className="text-sm font-bold text-[#24352D]">Mes transactions récentes</h3><p className="mt-0.5 text-[11px] text-[#68766E]">Historique de vos derniers règlements</p></div>
          </div>
          <div className="shrink-0 text-right"><p className="text-[10px] text-[#68766E]">Total affiché</p><p className="text-sm font-extrabold tabular-nums text-[#087443]">{formatCFA(totalRecent)}</p></div>
        </div>
        <div className="divide-y divide-[#EDF1EE]">
          {recent.map((p:any,index:number)=>{
            const meta=STATUS_META[p.statut]||STATUS_META.en_attente;
            const Icon=meta.icon;
            return (
              <div key={p.id||p.reference||index} className="flex min-w-0 items-center gap-3 py-3 first:pt-0 last:pb-0">
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${meta.surface}`}><ArrowDownLeft className="h-4 w-4"/></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><p className="text-sm font-bold tabular-nums text-[#24352D]">{formatCFA(p.montant_paye||p.montant)}</p><Badge variant="outline" className={`px-2 py-0.5 text-[9px] font-bold ${meta.cls}`}><Icon className="mr-1 h-3 w-3"/>{meta.label}</Badge></div>
                  <p className="mt-1 truncate text-[11px] font-medium text-[#526159]">{getPaymentTypeShortLabel(p.type_paiement)} <span className="text-[#9AA69F]">•</span> {p.reference||"Référence non renseignée"}</p>
                  <p className="mt-0.5 text-[10px] text-[#87938C]">{formatTransactionDate(p.date_paiement||p.created_at)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};
export default TransactionStatusWidget;
