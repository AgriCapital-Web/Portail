import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import ClientHome from "./client/ClientHome";
import { createDemoAccount } from "@/data/demoAccount";
import { canShowPayments, isLocalDemo } from "@/utils/portalRoles";
const ClientDashboard = lazy(() => import("./client/ClientDashboard"));
const ClientPayment = lazy(() => import("./client/ClientPayment"));
const PaymentReturn = lazy(() => import("./client/PaymentReturn"));
const ClientPlantationHub = lazy(() => import("./client/ClientPlantationHub"));
const StakeholderDashboard = lazy(() => import("./client/StakeholderDashboard"));
import { useAutoRefresh } from "@/hooks/useAutoRefresh";
import { supabase } from "@/integrations/supabase/client";
import ClientSeasonalMessage from "@/components/client/ClientSeasonalMessage";

type PrivateView = "dashboard" | "payment" | "plantation-hub";
const SESSION_KEYS = [
  "agri_client","agri_plantations","agri_paiements",
  "agri_portal_access_token","agri_demo","agri_demo_token","agri_demo_code","agri_contrat_solde_confirmed",
] as const;

const readJson = <T,>(key: string): T | null => {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
};

const clearPortalSession = () => SESSION_KEYS.forEach((key) => sessionStorage.removeItem(key));

const ClientPortal = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { id: plantationId } = useParams();
  const [searchParams] = useSearchParams();
  const [client, setClient] = useState<any>(null);
  const [plantations, setPlantations] = useState<any[]>([]);
  const [paiements, setPaiements] = useState<any[]>([]);
  const [restoring, setRestoring] = useState(true);
  const lastRestoreFetchAt = useRef(0);

  const pathname = location.pathname;

  // Chaque changement de vue privée doit ramener l'utilisateur au début de la page.
  // Cela rend immédiatement visibles l'en-tête et les onglets de « Ma Plantation ».
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  const isPaymentReturn = pathname === "/paiement/retour";
  const paymentPlantationId = pathname === "/paiements" ? searchParams.get("plantation_id") : null;
  const isHome = pathname === "/";
  const isDemoRoute = pathname === "/demo";
  const isPrivate = pathname !== "/";

  const privateView: PrivateView = useMemo(() => {
    if (pathname === "/paiements") return "payment";
    if (pathname === "/plantations" || pathname.startsWith("/plantations/")) return "plantation-hub";
    return "dashboard";
  }, [pathname]);

  useEffect(() => {
    if (pathname !== "/") return;
    const hasPaymentReturn =
      Boolean(searchParams.get("status")) ||
      Boolean(searchParams.get("reference") || searchParams.get("ref")) ||
      Boolean(searchParams.get("id") || searchParams.get("transaction_id"));
    if (hasPaymentReturn) {
      navigate({ pathname: "/paiement/retour", search: location.search }, { replace: true });
    }
  }, [pathname, searchParams, navigate, location.search]);

  useEffect(() => {
    let cancelled = false;

    const restore = async () => {
      if (isDemoRoute) {
        const fresh = createDemoAccount();
        setClient(fresh.client);
        setPlantations(fresh.plantations);
        setPaiements(fresh.paiements);
        sessionStorage.setItem("agri_client", JSON.stringify(fresh.client));
        sessionStorage.setItem("agri_plantations", JSON.stringify(fresh.plantations));
        sessionStorage.setItem("agri_paiements", JSON.stringify(fresh.paiements));
        sessionStorage.setItem("agri_demo", "1");
        sessionStorage.removeItem("agri_portal_access_token");
        if (!cancelled) setRestoring(false);
        return;
      }
      const storedClient = readJson<any>("agri_client");
      const storedPlantations = readJson<any[]>("agri_plantations") || [];
      const storedPaiements = readJson<any[]>("agri_paiements") || [];
      const token = sessionStorage.getItem("agri_portal_access_token");

      if (storedClient) {
        setClient((current: any) => JSON.stringify(current) === JSON.stringify(storedClient) ? current : storedClient);
        setPlantations((current: any[]) => JSON.stringify(current) === JSON.stringify(storedPlantations) ? current : storedPlantations);
        setPaiements((current: any[]) => JSON.stringify(current) === JSON.stringify(storedPaiements) ? current : storedPaiements);
      }

      if (isPaymentReturn) {
        if (!cancelled) setRestoring(false);
        return;
      }

      const isDemoSession = isLocalDemo(storedClient);

      if (!token && !storedClient) {
        if (!cancelled) {
          setClient(null);
          setPlantations([]);
          setPaiements([]);
          setRestoring(false);
          if (isPrivate) navigate("/", { replace: true });
        }
        return;
      }

      if (isHome && storedClient) navigate("/dashboard", { replace: true });

      if (isDemoSession) {
        if (!cancelled) setRestoring(false);
        return;
      }

      if (!navigator.onLine) {
        if (!cancelled) setRestoring(false);
        return;
      }

      // La navigation interne réutilise l'état déjà chargé. Le polling/Realtime
      // assure la fraîcheur des données sans relancer une requête bloquante à chaque clic.
      if (storedClient && Date.now() - lastRestoreFetchAt.current < 30_000) {
        if (!cancelled) setRestoring(false);
        return;
      }
      lastRestoreFetchAt.current = Date.now();

      try {
        const { data, error } = await supabase.functions.invoke("client-portal-data", {
          body: { access_token: token },
        });

        if (!cancelled && !error && data?.success) {
          const nextClient = data.client;
          const nextPlantations = data.plantations || [];
          const nextPaiements = data.paiements || [];
          setClient(nextClient);
          setPlantations(nextPlantations);
          setPaiements(nextPaiements);
          sessionStorage.setItem("agri_client", JSON.stringify(nextClient));
          sessionStorage.setItem("agri_plantations", JSON.stringify(nextPlantations));
          sessionStorage.setItem("agri_paiements", JSON.stringify(nextPaiements));
        } else if (!cancelled) {
          const httpStatus = error?.context?.status;
          const invalidSession = httpStatus === 401 || httpStatus === 403
            || data?.code === "SESSION_EXPIRED" || data?.code === "SESSION_INVALID";
          if (invalidSession) {
            clearPortalSession();
            setClient(null);
            setPlantations([]);
            setPaiements([]);
            if (pathname !== "/") navigate("/", { replace: true });
          } else {
            // Une panne passagère ne doit jamais effacer les données déjà affichées.
            console.warn("[AC_Clients] actualisation différée; données locales conservées", data?.error || error?.message || "Réponse temporairement indisponible");
            if (!storedClient && pathname !== "/") navigate("/", { replace: true });
          }
        }
      } catch (error: any) {
        if (!cancelled) {
          console.warn("[AC_Clients] restauration différée; session locale conservée", error?.message || error);
          if (!storedClient && pathname !== "/") navigate("/", { replace: true });
        }
      } finally {
        if (!cancelled) setRestoring(false);
      }
    };

    void restore();
    return () => { cancelled = true; };
  }, [isPaymentReturn, isHome, isDemoRoute, pathname, navigate]);

  useEffect(() => {
    if (!client || isPaymentReturn || privateView === "dashboard" || privateView === "plantation-hub") return;
    if (!canShowPayments(client)) navigate("/dashboard", { replace: true });
  }, [client, isPaymentReturn, privateView, navigate]);

  useEffect(() => {
    if (privateView !== "plantation-hub" || !plantationId || !plantations.length) return;
    if (!plantations.some((plantation) => plantation.id === plantationId)) {
      navigate("/plantations", { replace: true });
    }
  }, [privateView, plantationId, plantations, navigate]);

  useEffect(() => {
    document.title = "AC_Clients | AgriCapital";
    document.querySelector('link[rel="manifest"]')?.setAttribute("href", "/manifest-client.json");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#00643C");
  }, []);

  useEffect(() => {
    const ensure = (name: string) => {
      let el = document.querySelector('meta[name="' + name + '"]') as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute("name", name);
        document.head.appendChild(el);
      }
      return el;
    };
    const privatePage = isPrivate && !isHome;
    ensure("robots").setAttribute(
      "content",
      privatePage ? "noindex, nofollow, noarchive, nosnippet, noimageindex" : "index, follow",
    );
    ensure("googlebot").setAttribute(
      "content",
      privatePage ? "noindex, nofollow, noarchive" : "index, follow",
    );
  }, [isHome, isPrivate]);

  const { status, lastSync } = useAutoRefresh(
    client?.telephone,
    (nextClient, nextPlantations, nextPaiements) => {
      setClient(nextClient);
      setPlantations(nextPlantations);
      setPaiements(nextPaiements);
      sessionStorage.setItem("agri_client", JSON.stringify(nextClient));
      sessionStorage.setItem("agri_plantations", JSON.stringify(nextPlantations));
      sessionStorage.setItem("agri_paiements", JSON.stringify(nextPaiements));
    },
  );

  const handleLogin = (clientData: any, plants: any[], paies: any[]) => {
    // Les données viennent d'être chargées et validées par ClientHome.
    // Évite une seconde restauration immédiate lors du passage vers /dashboard.
    lastRestoreFetchAt.current = Date.now();
    setClient(clientData);
    setPlantations(plants);
    setPaiements(paies);
    sessionStorage.setItem("agri_client", JSON.stringify(clientData));
    sessionStorage.setItem("agri_plantations", JSON.stringify(plants));
    sessionStorage.setItem("agri_paiements", JSON.stringify(paies));
    navigate(isLocalDemo(clientData) ? "/demo" : "/dashboard", { replace: true });
  };

  const handleLogout = () => {
    clearPortalSession();
    setClient(null);
    setPlantations([]);
    setPaiements([]);
    navigate("/", { replace: true });
  };

  const goPayment = (plantationId?: string) => {
    if (!canShowPayments(client)) return;
    navigate(plantationId ? `/paiements?plantation_id=${encodeURIComponent(plantationId)}` : "/paiements");
  };

  const renderView = () => {
    if (isHome) return <ClientHome onLogin={handleLogin} />;
    if (isPaymentReturn) return <PaymentReturn onBack={() => navigate(client ? "/dashboard" : "/", { replace: true })} />;
    if (!client) return null;

    if (client.pre_activation) {
      return <ClientPayment client={client} plantations={[]} paiements={paiements} onBack={() => { lastRestoreFetchAt.current = 0; navigate("/dashboard", { replace: true }); }} />;
    }

    if (privateView === "plantation-hub" && plantations.length === 0) {
      navigate("/dashboard", { replace: true });
      return null;
    }

    if (privateView === "plantation-hub") {
      return (
        <ClientPlantationHub
          client={client}
          plantations={plantations}
          initialPlantationId={plantationId}
          onPlantationChange={(id) => navigate("/plantations/" + encodeURIComponent(id))}
          onPayment={(id) => goPayment(id)}
          onBack={() => navigate("/dashboard")}
        />
      );
    }

    if (client.portal_primary_role !== "client" || client.type_client === "proprietaire_foncier" || client.is_proprietaire_foncier || (client.portal_roles || []).includes("proprietaire_foncier")) {
      return (
        <StakeholderDashboard
          client={client}
          plantations={plantations}
          onPlantationHub={(id?: string) => navigate(id ? "/plantations/" + encodeURIComponent(id) : "/plantations")}
          onLogout={handleLogout}
        />
      );
    }

    if (privateView === "payment") {
      return (
        <ClientPayment
          client={client}
          plantations={plantations}
          paiements={paiements}
          initialPlantationId={paymentPlantationId}
          onBack={() => navigate("/dashboard")}
        />
      );
    }

    return (
      <ClientDashboard
        client={client}
        plantations={plantations}
        paiements={paiements}
        syncStatus={status}
        lastSync={lastSync}
        onPayment={() => goPayment()}
        onPlantationHub={(id?: string) => navigate(id ? "/plantations/" + encodeURIComponent(id) : "/plantations")}
        onLogout={handleLogout}
      />
    );
  };

  if (restoring && !isPaymentReturn && !client && !isHome) {
    return <div className="min-h-screen bg-background flex items-center justify-center text-primary">Chargement de votre espace…</div>;
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center text-primary">Chargement de votre espace…</div>}>
      <>
        {client && !isHome && !isPaymentReturn && <ClientSeasonalMessage />}
        {renderView()}
      </>
    </Suspense>
  );
};

export default ClientPortal;
