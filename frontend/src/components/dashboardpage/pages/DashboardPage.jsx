import { useEffect, useState } from "react";
import "./dashboardpage.css";
import { ToastProvider } from "../../dashboardpage/context/ToastContext";
import useVyaparData from "../../dashboardpage/hooks/useVyaparDataImpl.real.js";


import Sidebar from "../../dashboardpage/components/dashboard/Sidebar";
import DashboardHeader from "../../dashboardpage/components/dashboard/DashboardHeader";
import ModalHost from "../../dashboardpage/components/dashboard/ModalHost";
import AIAssistant from "../../dashboardpage/components/dashboard/AIAssistant";

import OverviewView from "../../dashboardpage/components/dashboard/views/OverviewView";
import DailyEntryView from "../../dashboardpage/components/dashboard/views/DailyEntryView";
import InventoryView from "../../dashboardpage/components/dashboard/views/InventoryView";
import CustomersView from "../../dashboardpage/components/dashboard/views/CustomersView";
import PaymentsView from "../../dashboardpage/components/dashboard/views/PaymentsView";
import HistoryView from "../../dashboardpage/components/dashboard/views/HistoryView";
import SetupView from "../../dashboardpage/components/dashboard/views/SetupView";

/**
 * DashboardPage — coordinator only.
 *
 * Everything that used to live inline here (KPI math, AI chat, the six form
 * components, the history feed, per-view markup) now lives in useVyaparData
 * and components/dashboard/*. This file's only jobs are: hold navigation
 * state (which view / which modal is open) and hand the right slice of data
 * down to whichever view is active.
 */
function DashboardPageInner() {
  const { data, mutators, kpis, charts, allHistory, chat } = useVyaparData();
  const [view, setView] = useState("overview");
  const [modal, setModal] = useState(null);

  const { push, remove, updateBusiness, updateTargets, updateFixed, markPaymentPaid, clearAllData } = mutators;

  // close modal on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") setModal(null); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const handleSave = (key, item) => {
    push(key, item);
    setModal(null);
  };

  return (
    <div className="db-root">
      <Sidebar
        view={view}
        setView={setView}
        business={data.business}
        aiBadge={data.chatHistory.filter((m) => m.role === "ai").length}
        historyBadge={allHistory.length}
      />

      <div className="db-main">
        <DashboardHeader
          view={view}
          business={data.business}
          todayStr={kpis.todayStr}
          pendingAmt={kpis.pendingAmt}
          onAddSale={() => setModal("quickSale")}
        />

        <div className="db-content">
          {view === "overview" && (
            <OverviewView
              kpis={kpis}
              charts={charts}
              allHistory={allHistory}
              data={data}
              onOpenModal={setModal}
              onNavigate={setView}
            />
          )}

          {view === "daily" && (
            <DailyEntryView
              todayStr={kpis.todayStr}
              todaySales={kpis.todaySales ?? []}
              todayExp={kpis.todayExp ?? []}
              todayRevenue={kpis.todayRevenue ?? 0}
              todayOrders={kpis.todayOrders ?? 0}
              avgBill={kpis.avgBill ?? 0}
              todayExpAmt={kpis.todayExpAmt ?? 0}
              pendingAmt={kpis.pendingAmt ?? 0}
              fixedExpenses={data.fixedExpenses ?? {}}
              updateFixed={updateFixed ?? (() => {})}
              onOpenModal={setModal ?? (() => {})}
              onRemove={remove ?? (() => {})}
            />
          )}


          {view === "stock" && (
            <InventoryView products={data.products} onOpenModal={setModal} onRemove={remove} />
          )}

          {view === "customers" && (
            <CustomersView customers={data.customers} onOpenModal={setModal} onRemove={remove} />
          )}

          {view === "payments" && (
            <PaymentsView
              payments={data.payments}
              pendingAmt={kpis.pendingAmt}
              onOpenModal={setModal}
              onMarkPaid={markPaymentPaid}
            />
          )}

          {view === "ai" && (
            <AIAssistant
              chatHistory={data.chatHistory}
              chatInput={chat.chatInput}
              setChatInput={chat.setChatInput}
              aiLoading={chat.aiLoading}
              sendChat={chat.sendChat}
              chatEndRef={chat.chatEndRef}
            />
          )}

          {view === "history" && <HistoryView allHistory={allHistory} onRemove={remove} />}

          {view === "setup" && (
            <SetupView
              business={data.business}
              monthlyTargets={data.monthlyTargets}
              updateBusiness={updateBusiness}
              updateTargets={updateTargets}
              clearAllData={clearAllData}
              counts={{ products: data.products.length, customers: data.customers.length, transactions: allHistory.length }}
            />
          )}
        </div>
      </div>

      <ModalHost modal={modal} data={data} onClose={() => setModal(null)} onSave={handleSave} />
    </div>
  );
}

/* ToastProvider wraps the page so every form/component below can call useToast(). */
export default function DashboardPage() {
  return (
    <ToastProvider>
      <DashboardPageInner />
    </ToastProvider>
  );
}
