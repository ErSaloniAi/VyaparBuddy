import SalesTrendChart from "./charts/SalesTrendChart";
import RevenueProfitChart from "./charts/RevenueProfitChart";
import TopProductsChart from "./charts/TopProductsChart";
import InventoryStatusChart from "./charts/InventoryStatusChart";

/* New section (previously the dashboard had no charts at all — only tables and KPI numbers).
   Two rows of two so it reads left-to-right, most-important-first, and collapses to one
   column at tablet/mobile via .charts-grid in CSS. */
export default function ChartsSection({ salesTrend, topProducts, inventoryStatus }) {
  return (
    <section className="charts-grid" aria-label="Business performance charts">
      <SalesTrendChart data={salesTrend} />
      <RevenueProfitChart data={salesTrend} />
      <TopProductsChart data={topProducts} />
      <InventoryStatusChart status={inventoryStatus} />
    </section>
  );
}
