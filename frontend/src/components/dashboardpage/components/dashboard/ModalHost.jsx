import SaleForm from "./forms/SaleForm";
import ExpenseForm from "./forms/ExpenseForm";
import ProductForm from "./forms/ProductForm";
import CustomerForm from "./forms/CustomerForm";
import PurchaseForm from "./forms/PurchaseForm";
import PaymentForm from "./forms/PaymentForm";

const TITLES = {
  quickSale: "🛍️ Record Sale",
  addExpense: "💸 Add Expense",
  addProduct: "📦 Add Product to Catalogue",
  addCustomer: "👤 Add Customer",
  addPurchase: "📥 Record Stock Purchase",
  addPayment: "💳 Record Payment Received",
  addPaymentOut: "💸 Record Supplier Payment",
};

/* Single modal shell — replaces the ~750-line inline JSX switch in the
   original file. Escape-to-close is handled by the parent (DashboardPage)
   since it's a page-level keyboard concern, not a modal-rendering concern. */
export default function ModalHost({ modal, data, onClose, onSave }) {
  if (!modal) return null;

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal-box ${modal === "addProduct" ? "modal-lg" : ""}`}>
        <div className="modal-accent-bar" />
        <div className="modal-header">
          <div>
            <div className="modal-title">{TITLES[modal]}</div>
            <div className="modal-subtitle">All fields marked * are mandatory for accurate reporting</div>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close dialog">✕</button>
        </div>
        <div className="modal-body">
          {modal === "quickSale" && (
            <SaleForm products={data.products} customers={data.customers} onSave={(item) => onSave("sales", item)} onCancel={onClose} />
          )}
          {modal === "addExpense" && <ExpenseForm onSave={(item) => onSave("expenses", item)} onCancel={onClose} />}
          {modal === "addProduct" && <ProductForm onSave={(item) => onSave("products", item)} onCancel={onClose} />}
          {modal === "addCustomer" && <CustomerForm onSave={(item) => onSave("customers", item)} onCancel={onClose} />}
          {modal === "addPurchase" && (
            <PurchaseForm products={data.products} onSave={(item) => onSave("purchases", item)} onCancel={onClose} />
          )}
          {modal === "addPayment" && (
            <PaymentForm type="receivable" customers={data.customers} onSave={(item) => onSave("payments", item)} onCancel={onClose} />
          )}
          {modal === "addPaymentOut" && (
            <PaymentForm type="payable" customers={data.customers} onSave={(item) => onSave("payments", item)} onCancel={onClose} />
          )}
        </div>
      </div>
    </div>
  );
}
