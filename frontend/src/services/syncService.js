import { api } from '../api/authService';

// Reusable helper to safely unwrap DRF cursor pagination responses ({ results: [...] }) or raw arrays
export function unwrapPaginatedResponse(resData) {
  if (!resData) return [];
  if (Array.isArray(resData)) return resData;
  if (resData.results && Array.isArray(resData.results)) return resData.results;
  if (resData.data && Array.isArray(resData.data)) return resData.data;
  if (resData.data?.results && Array.isArray(resData.data.results)) return resData.data.results;
  return [];
}

export const syncService = {
  async syncFromBackend() {
    try {
      // 1. Fetch Products
      const { data: rawProducts } = await api.get('/products/');
      const products = unwrapPaginatedResponse(rawProducts);
      const localProducts = products.map(p => ({
        id: p.id,
        uuid: p.uuid || p.id,
        product_name: p.product_name,
        sku: p.sku,
        barcode: p.barcode || '',
        unit: p.unit || 'pcs',
        cost_price: parseFloat(p.cost_price),
        selling_price: parseFloat(p.selling_price),
        min_stock: parseFloat(p.min_stock),
        location: p.location || '',
        stock_quantity: parseFloat(p.stock_quantity || 0)
      }));
      localStorage.setItem('vyaparbuddy_manual_products', JSON.stringify(localProducts));

      // 2. Fetch Customers
      const { data: rawCustomers } = await api.get('/customers/');
      const customers = unwrapPaginatedResponse(rawCustomers);
      const localCustomers = customers.map(c => ({
        id: c.id,
        customer_name: c.customer_name,
        phone: c.phone || '',
        email: c.email || '',
        address: c.address || '',
        gstin: c.gstin || '',
        credit_limit: parseFloat(c.credit_limit),
        opening_balance: parseFloat(c.opening_balance)
      }));
      localStorage.setItem('vyaparbuddy_manual_customers', JSON.stringify(localCustomers));

      // 3. Fetch Suppliers
      const { data: rawSuppliers } = await api.get('/suppliers/');
      const suppliers = unwrapPaginatedResponse(rawSuppliers);
      const localSuppliers = suppliers.map(s => ({
        id: s.id,
        supplier_name: s.supplier_name,
        phone: s.phone || '',
        email: s.email || '',
        address: s.address || '',
        gstin: s.gstin || '',
        opening_balance: parseFloat(s.opening_balance)
      }));
      localStorage.setItem('vyaparbuddy_manual_suppliers', JSON.stringify(localSuppliers));

      // 4. Fetch Transactions (Invoices, Bills, Expenses, Payments) to populate Today Entries
      const { data: rawInvoices } = await api.get('/transactions/invoices/');
      const { data: rawBills } = await api.get('/transactions/bills/');
      const { data: rawExpenses } = await api.get('/transactions/expenses/');
      const { data: rawPayments } = await api.get('/transactions/payments/');

      const invoices = unwrapPaginatedResponse(rawInvoices);
      const bills = unwrapPaginatedResponse(rawBills);
      const expenses = unwrapPaginatedResponse(rawExpenses);
      const payments = unwrapPaginatedResponse(rawPayments);

      const entries = [];
      invoices.forEach(inv => {
        entries.push({
          id: inv.id,
          type: 'sale',
          amount: parseFloat(inv.total_amount),
          time: new Date(inv.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
          description: `Sale Invoice ${inv.invoice_number} to ${inv.customer_name || 'Cash Sale'}`
        });
      });
      bills.forEach(b => {
        entries.push({
          id: b.id,
          type: 'purchase',
          amount: parseFloat(b.total_amount),
          time: new Date(b.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
          description: `Purchase Bill ${b.bill_number} from ${b.supplier_name || 'Vendor'}`
        });
      });
      expenses.forEach(e => {
        entries.push({
          id: e.id,
          type: 'expense',
          amount: parseFloat(e.amount),
          time: new Date(e.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
          description: `Expense: ${e.category} (${e.description || ''})`
        });
      });
      payments.forEach(p => {
        entries.push({
          id: p.id,
          type: p.type === 'payment_in' ? 'payment_in' : 'payment_out',
          amount: parseFloat(p.amount),
          time: new Date(p.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
          description: `${p.type === 'payment_in' ? 'Collection' : 'Payout'} for ${p.party_name}`
        });
      });

      localStorage.setItem('vyaparbuddy_today_entries', JSON.stringify(entries));
      return true;
    } catch (err) {
      console.error("Failed to sync backend data to localStorage:", err);
      return false;
    }
  }
};
