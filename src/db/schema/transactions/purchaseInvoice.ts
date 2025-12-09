import { pgTable, varchar, timestamp, date, decimal, boolean, text } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies } from '../core/company';
import { accounts } from '../core/account';
import { costCenters } from '../core/costCenter';

export const purchaseInvoices = pgTable('purchase_invoices', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  namingSeries: varchar('naming_series', { length: 50 }),
  supplier: varchar('supplier', { length: 255 }).notNull(), // Supplier ID
  supplierName: varchar('supplier_name', { length: 255 }),
  companyId: varchar('company_id', { length: 255 }).notNull().references(() => companies.id),
  postingDate: date('posting_date').notNull(),
  dueDate: date('due_date'),
  billNo: varchar('bill_no', { length: 255 }), // Supplier invoice number
  billDate: date('bill_date'), // Supplier invoice date
  currency: varchar('currency', { length: 10 }).default('USD'),
  conversionRate: decimal('conversion_rate', { precision: 20, scale: 6 }).default('1'),
  creditTo: varchar('credit_to', { length: 255 }).references(() => accounts.id), // Payable account
  partyAccountCurrency: varchar('party_account_currency', { length: 10 }),
  netTotal: decimal('net_total', { precision: 20, scale: 2 }).default('0'),
  baseNetTotal: decimal('base_net_total', { precision: 20, scale: 2 }).default('0'),
  totalTaxesAndCharges: decimal('total_taxes_and_charges', { precision: 20, scale: 2 }).default('0'),
  baseTotalTaxesAndCharges: decimal('base_total_taxes_and_charges', { precision: 20, scale: 2 }).default('0'),
  discountAmount: decimal('discount_amount', { precision: 20, scale: 2 }).default('0'),
  baseDiscountAmount: decimal('base_discount_amount', { precision: 20, scale: 2 }).default('0'),
  grandTotal: decimal('grand_total', { precision: 20, scale: 2 }).default('0'),
  baseGrandTotal: decimal('base_grand_total', { precision: 20, scale: 2 }).default('0'),
  roundingAdjustment: decimal('rounding_adjustment', { precision: 20, scale: 2 }).default('0'),
  baseRoundingAdjustment: decimal('base_rounding_adjustment', { precision: 20, scale: 2 }).default('0'),
  roundedTotal: decimal('rounded_total', { precision: 20, scale: 2 }).default('0'),
  baseRoundedTotal: decimal('base_rounded_total', { precision: 20, scale: 2 }).default('0'),
  totalAdvance: decimal('total_advance', { precision: 20, scale: 2 }).default('0'),
  baseTotalAdvance: decimal('base_total_advance', { precision: 20, scale: 2 }).default('0'),
  outstandingAmount: decimal('outstanding_amount', { precision: 20, scale: 2 }).default('0'),
  baseOutstandingAmount: decimal('base_outstanding_amount', { precision: 20, scale: 2 }).default('0'),
  paidAmount: decimal('paid_amount', { precision: 20, scale: 2 }).default('0'),
  basePaidAmount: decimal('base_paid_amount', { precision: 20, scale: 2 }).default('0'),
  writeOffAmount: decimal('write_off_amount', { precision: 20, scale: 2 }).default('0'),
  baseWriteOffAmount: decimal('base_write_off_amount', { precision: 20, scale: 2 }).default('0'),
  costCenterId: varchar('cost_center_id', { length: 255 }).references(() => costCenters.id),
  project: varchar('project', { length: 255 }),
  purchaseOrder: varchar('purchase_order', { length: 255 }), // Reference to Purchase Order
  purchaseReceipt: varchar('purchase_receipt', { length: 255 }), // Reference to Purchase Receipt
  isReturn: boolean('is_return').default(false),
  returnAgainst: varchar('return_against', { length: 255 }), // Reference to original invoice
  isOpening: boolean('is_opening').default(false),
  remarks: text('remarks'),
  status: varchar('status', { length: 50 }).default('Draft'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export const purchaseInvoiceItems = pgTable('purchase_invoice_items', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  purchaseInvoiceId: varchar('purchase_invoice_id', { length: 255 }).notNull().references(() => purchaseInvoices.id, { onDelete: 'cascade' }),
  itemCode: varchar('item_code', { length: 255 }).notNull(), // Item ID or code
  itemName: varchar('item_name', { length: 255 }),
  description: text('description'),
  qty: decimal('qty', { precision: 20, scale: 3 }).default('0'),
  uom: varchar('uom', { length: 50 }), // Unit of Measure
  rate: decimal('rate', { precision: 20, scale: 2 }).default('0'),
  baseRate: decimal('base_rate', { precision: 20, scale: 2 }).default('0'),
  amount: decimal('amount', { precision: 20, scale: 2 }).default('0'),
  baseAmount: decimal('base_amount', { precision: 20, scale: 2 }).default('0'),
  discountPercentage: decimal('discount_percentage', { precision: 20, scale: 2 }).default('0'),
  discountAmount: decimal('discount_amount', { precision: 20, scale: 2 }).default('0'),
  netRate: decimal('net_rate', { precision: 20, scale: 2 }).default('0'),
  baseNetRate: decimal('base_net_rate', { precision: 20, scale: 2 }).default('0'),
  netAmount: decimal('net_amount', { precision: 20, scale: 2 }).default('0'),
  baseNetAmount: decimal('base_net_amount', { precision: 20, scale: 2 }).default('0'),
  expenseAccount: varchar('expense_account', { length: 255 }).references(() => accounts.id),
  costCenterId: varchar('cost_center_id', { length: 255 }).references(() => costCenters.id),
  project: varchar('project', { length: 255 }),
  purchaseOrder: varchar('purchase_order', { length: 255 }),
  purchaseOrderItem: varchar('purchase_order_item', { length: 255 }),
  purchaseReceipt: varchar('purchase_receipt', { length: 255 }),
  purchaseReceiptItem: varchar('purchase_receipt_item', { length: 255 }),
  warehouse: varchar('warehouse', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type PurchaseInvoice = typeof purchaseInvoices.$inferSelect;
export type NewPurchaseInvoice = typeof purchaseInvoices.$inferInsert;
export type PurchaseInvoiceItem = typeof purchaseInvoiceItems.$inferSelect;
export type NewPurchaseInvoiceItem = typeof purchaseInvoiceItems.$inferInsert;

