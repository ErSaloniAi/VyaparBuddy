import KPICards from "../KPICards";
import QuickActions from "../QuickActions";
import ChartsSection from "../ChartsSection";
import BusinessHealthPanel from "../BusinessHealthPanel";
import RecentActivity from "../RecentActivity";
import MonthPnLPanel from "../MonthPnLPanel";

/* Composition root for the "overview" tab — order follows the spec's
   information hierarchy: quick actions → KPIs → charts → health/activity → P&L. */
export default function OverviewView({ kpis, charts, allHistory, data, onOpenModal, onNavigate, onGenerateReport }) {
  return (
    <>
      <QuickActions onOpenModal={onOpenModal} onGenerateReport={onGenerateReport} />

      <KPICards
        todayRevenue={kpis.todayRevenue}
        monthRevenue={kpis.monthRevenue}
        todayProfit={kpis.todayProfit}
        todayOrders={kpis.todayOrders}
        avgBill={kpis.avgBill}
        pendingAmt={kpis.pendingAmt}
        overdueCount={data.payments.filter((p) => p.type === "receivable" && !p.received).length}
        inventoryStatus={charts.inventoryStatus}
        healthScore={kpis.healthScore}
      />

      <ChartsSection
        salesTrend={charts.salesTrend}
        topProducts={charts.topProducts}
        inventoryStatus={charts.inventoryStatus}
      />

      <div className="two-col">
        <BusinessHealthPanel
          healthScore={kpis.healthScore}
          targetHit={kpis.targetHit}
          profitMargin={kpis.profitMargin}
          productsCount={data.products.length}
          customersCount={data.customers.length}
          pendingAmt={kpis.pendingAmt}
          monthRevenue={kpis.monthRevenue}
          monthlyTargetRevenue={Number(data.monthlyTargets.revenue || 0)}
        />
        <RecentActivity items={allHistory} onViewAll={() => onNavigate("history")} />
      </div>

      <MonthPnLPanel
        monthRevenue={kpis.monthRevenue}
        monthCOGS={kpis.monthCOGS}
        monthExpAmt={kpis.monthExpAmt}
        monthProfit={kpis.monthProfit}
        profitMargin={kpis.profitMargin}
        monthOrders={kpis.monthOrders}
      />
    </>
  );
}
