import { pgTable, varchar, timestamp, date, decimal, boolean, text, integer } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies } from './company';
import { accounts } from './account';
import { costCenters } from './costCenter';

export const paymentReconciliations = pgTable('payment_reconciliations', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  companyId: varchar('company_id', { length: 255 }).notNull().references(() => companies.id),
  partyType: varchar('party_type', { length: 50 }).notNull(), // Customer, Supplier, Employee, Shareholder
  party: varchar('party', { length: 255 }).notNull(),
  receivablePayableAccountId: varchar('receivable_payable_account_id', { length: 255 }).notNull().references(() => accounts.id),
  defaultAdvanceAccountId: varchar('default_advance_account_id', { length: 255 }).references(() => accounts.id),
  bankCashAccountId: varchar('bank_cash_account_id', { length: 255 }).references(() => accounts.id),
  costCenterId: varchar('cost_center_id', { length: 255 }).references(() => costCenters.id),
  project: varchar('project', { length: 255 }),
  fromInvoiceDate: date('from_invoice_date'),
  toInvoiceDate: date('to_invoice_date'),
  fromPaymentDate: date('from_payment_date'),
  toPaymentDate: date('to_payment_date'),
  minimumInvoiceAmount: decimal('minimum_invoice_amount', { precision: 20, scale: 2 }).default('0'),
  maximumInvoiceAmount: decimal('maximum_invoice_amount', { precision: 20, scale: 2 }).default('0'),
  minimumPaymentAmount: decimal('minimum_payment_amount', { precision: 20, scale: 2 }).default('0'),
  maximumPaymentAmount: decimal('maximum_payment_amount', { precision: 20, scale: 2 }).default('0'),
  invoiceLimit: integer('invoice_limit').default(100),
  paymentLimit: integer('payment_limit').default(100),
  status: varchar('status', { length: 50 }).default('Draft'), // Draft, Reconciled, Cancelled
  remarks: text('remarks'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export const paymentReconciliationInvoices = pgTable('payment_reconciliation_invoices', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  paymentReconciliationId: varchar('payment_reconciliation_id', { length: 255 }).notNull().references(() => paymentReconciliations.id, { onDelete: 'cascade' }),
  invoiceType: varchar('invoice_type', { length: 50 }), // Sales Invoice, Purchase Invoice, Journal Entry
  invoiceNumber: varchar('invoice_number', { length: 255 }),
  invoiceDate: date('invoice_date'),
  amount: decimal('amount', { precision: 20, scale: 2 }),
  outstandingAmount: decimal('outstanding_amount', { precision: 20, scale: 2 }),
  currency: varchar('currency', { length: 10 }),
  exchangeRate: decimal('exchange_rate', { precision: 20, scale: 6 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const paymentReconciliationPayments = pgTable('payment_reconciliation_payments', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  paymentReconciliationId: varchar('payment_reconciliation_id', { length: 255 }).notNull().references(() => paymentReconciliations.id, { onDelete: 'cascade' }),
  referenceType: varchar('reference_type', { length: 50 }), // Payment Entry, Journal Entry, etc.
  referenceName: varchar('reference_name', { length: 255 }),
  referenceRow: varchar('reference_row', { length: 255 }),
  postingDate: date('posting_date'),
  isAdvance: boolean('is_advance').default(false),
  amount: decimal('amount', { precision: 20, scale: 2 }),
  differenceAmount: decimal('difference_amount', { precision: 20, scale: 2 }).default('0'),
  currency: varchar('currency', { length: 10 }),
  exchangeRate: decimal('exchange_rate', { precision: 20, scale: 6 }),
  costCenterId: varchar('cost_center_id', { length: 255 }).references(() => costCenters.id),
  remarks: text('remarks'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const paymentReconciliationAllocations = pgTable('payment_reconciliation_allocations', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  paymentReconciliationId: varchar('payment_reconciliation_id', { length: 255 }).notNull().references(() => paymentReconciliations.id, { onDelete: 'cascade' }),
  invoiceType: varchar('invoice_type', { length: 50 }),
  invoiceNumber: varchar('invoice_number', { length: 255 }),
  invoiceDate: date('invoice_date'),
  invoiceAmount: decimal('invoice_amount', { precision: 20, scale: 2 }),
  invoiceOutstandingAmount: decimal('invoice_outstanding_amount', { precision: 20, scale: 2 }),
  referenceType: varchar('reference_type', { length: 50 }),
  referenceName: varchar('reference_name', { length: 255 }),
  referenceRow: varchar('reference_row', { length: 255 }),
  allocatedAmount: decimal('allocated_amount', { precision: 20, scale: 2 }),
  differenceAmount: decimal('difference_amount', { precision: 20, scale: 2 }).default('0'),
  differenceAccountId: varchar('difference_account_id', { length: 255 }).references(() => accounts.id),
  gainLossPostingDate: date('gain_loss_posting_date'),
  debitOrCreditNotePostingDate: date('debit_or_credit_note_posting_date'),
  costCenterId: varchar('cost_center_id', { length: 255 }).references(() => costCenters.id),
  remarks: text('remarks'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type PaymentReconciliation = typeof paymentReconciliations.$inferSelect;
export type NewPaymentReconciliation = typeof paymentReconciliations.$inferInsert;
export type PaymentReconciliationInvoice = typeof paymentReconciliationInvoices.$inferSelect;
export type NewPaymentReconciliationInvoice = typeof paymentReconciliationInvoices.$inferInsert;
export type PaymentReconciliationPayment = typeof paymentReconciliationPayments.$inferSelect;
export type NewPaymentReconciliationPayment = typeof paymentReconciliationPayments.$inferInsert;
export type PaymentReconciliationAllocation = typeof paymentReconciliationAllocations.$inferSelect;
export type NewPaymentReconciliationAllocation = typeof paymentReconciliationAllocations.$inferInsert;

