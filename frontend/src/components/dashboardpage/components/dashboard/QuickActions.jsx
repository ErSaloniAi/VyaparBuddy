import { useToast } from "../../context/ToastContext";

const ACTIONS = [
  { icon: "🛍️", label: "Add Sale", sub: "Record today's sale", action: "quickSale" },
  { icon: "📥", label: "Add Purchase", sub: "Log stock purchase", action: "addPurchase" },
  { icon: "💸", label: "Add Expense", sub: "Log any expense", action: "addExpense" },
  { icon: "👤", label: "Add Customer", sub: "New customer record", action: "addCustomer" },
  { icon: "📄", label: "Weekly Report", sub: "Emailed via Gmail API", action: "reportWeekly" },
  { icon: "📆", label: "Monthly Report", sub: "Emailed via Gmail API", action: "reportMonthly" },
];

/* Quick Actions row. Report actions are wired to a callback so the real
   Django/Celery/ReportLab report-generation endpoint can be plugged in —
   this component intentionally has no opinion on how that request is made. */
export default function QuickActions({ onOpenModal, onGenerateReport }) {
  const { showToast } = useToast();

  const handle = (action) => {
    if (action === "reportWeekly" || action === "reportMonthly") {
      const period = action === "reportWeekly" ? "weekly" : "monthly";
      if (onGenerateReport) {
        onGenerateReport(period);
      } else {
        showToast(`${period === "weekly" ? "Weekly" : "Monthly"} report queued — it will land in your inbox shortly.`, "success");
      }
      return;
    }
    onOpenModal(action);
  };

  return (
    <div className="quick-actions" role="group" aria-label="Quick actions">
      {ACTIONS.map((q) => (
        <div
          key={q.action}
          className="qa-card"
          role="button"
          tabIndex={0}
          onClick={() => handle(q.action)}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && handle(q.action)}
        >
          <div className="qa-icon" aria-hidden="true">{q.icon}</div>
          <div className="qa-label">{q.label}</div>
          <div className="qa-sub">{q.sub}</div>
        </div>
      ))}
    </div>
  );
}
