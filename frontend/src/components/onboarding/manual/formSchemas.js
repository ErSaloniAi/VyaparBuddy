import { z } from 'zod';

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;

// ─── Products Schema ────────────────────────────────────────────────────────

export const productSchema = z.object({
  product_name: z.string().min(2, 'Product Name must be at least 2 characters'),
  sku: z.string().optional(),
  category: z.string().optional(),
  selling_price: z.coerce.number().min(0, 'Selling Price cannot be negative'),
  cost_price: z.coerce.number().min(0, 'Cost Price cannot be negative').optional(),
  stock_quantity: z.coerce.number().int().min(0, 'Stock Quantity cannot be negative').optional(),
  unit: z.string().default('PCS'),
});

// ─── Customers Schema ───────────────────────────────────────────────────────

export const customerSchema = z.object({
  customer_name: z.string().min(2, 'Customer Name must be at least 2 characters'),
  phone: z.string().refine((val) => !val || PHONE_REGEX.test(val), {
    message: 'Must be a valid 10-digit number starting with 6-9',
  }).optional().or(z.literal('')),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  address: z.string().optional(),
  city: z.string().optional(),
  gstin: z.string().refine((val) => !val || GSTIN_REGEX.test(val.toUpperCase()), {
    message: 'Invalid GSTIN format',
  }).optional().or(z.literal('')),
});

// ─── Suppliers Schema ───────────────────────────────────────────────────────

export const supplierSchema = z.object({
  supplier_name: z.string().min(2, 'Supplier Name must be at least 2 characters'),
  phone: z.string().refine((val) => !val || PHONE_REGEX.test(val), {
    message: 'Must be a valid 10-digit number starting with 6-9',
  }).optional().or(z.literal('')),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  address: z.string().optional(),
  city: z.string().optional(),
  gstin: z.string().refine((val) => !val || GSTIN_REGEX.test(val.toUpperCase()), {
    message: 'Invalid GSTIN format',
  }).optional().or(z.literal('')),
});

// ─── Employees Schema ───────────────────────────────────────────────────────

export const employeeSchema = z.object({
  employee_name: z.string().min(2, 'Employee Name must be at least 2 characters'),
  role: z.string().min(2, 'Role must be specified'),
  salary: z.coerce.number().min(0, 'Salary cannot be negative'),
  phone: z.string().refine((val) => !val || PHONE_REGEX.test(val), {
    message: 'Must be a valid 10-digit number starting with 6-9',
  }).optional().or(z.literal('')),
  joining_date: z.string().min(1, 'Joining date is required'),
});

// ─── Opening Stock Schema ───────────────────────────────────────────────────

export const openingStockSchema = z.object({
  product_name: z.string().min(2, 'Product Name must be specified'),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
  unit_cost: z.coerce.number().min(0, 'Unit Cost cannot be negative'),
  warehouse_location: z.string().optional(),
});

// ─── Expenses Schema ────────────────────────────────────────────────────────

export const expenseSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  category: z.string().min(2, 'Please select/enter an expense category'),
  amount: z.coerce.number().min(1, 'Amount must be at least 1'),
  payment_mode: z.enum(['Cash', 'Bank Transfer', 'UPI']).default('Cash'),
  description: z.string().optional(),
});
