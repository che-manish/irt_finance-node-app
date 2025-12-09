import { pgTable, varchar, timestamp, date, decimal, boolean, text } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies } from './company';
import { bankAccounts } from './bankAccount';
import { accounts } from './account';

export const bankReconciliations = pgTable('bank_reconciliations', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  companyId: varchar('company_id', { length: 255 }).notNull().references(() => companies.id),
  bankAccountId: varchar('bank_account_id', { length: 255 }).notNull().references(() => bankAccounts.id),
  accountId: varchar('account_id', { length: 255 }).notNull().references(() => accounts.id),
  fromDate: date('from_date').notNull(),
  toDate: date('to_date').notNull(),
  accountOpeningBalance: decimal('account_opening_balance', { precision: 20, scale: 2 }).default('0'),
  bankStatementClosingBalance: decimal('bank_statement_closing_balance', { precision: 20, scale: 2 }).default('0'),
  accountCurrency: varchar('account_currency', { length: 10 }),
  filterByReferenceDate: boolean('filter_by_reference_date').default(false),
  fromReferenceDate: date('from_reference_date'),
  toReferenceDate: date('to_reference_date'),
  status: varchar('status', { length: 50 }).default('Draft'), // Draft, Reconciled, Cancelled
  remarks: text('remarks'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export const bankReconciliationEntries = pgTable('bank_reconciliation_entries', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  bankReconciliationId: varchar('bank_reconciliation_id', { length: 255 }).notNull().references(() => bankReconciliations.id, { onDelete: 'cascade' }),
  voucherType: varchar('voucher_type', { length: 50 }), // Payment Entry, Journal Entry, Sales Invoice, etc.
  voucherNo: varchar('voucher_no', { length: 255 }),
  postingDate: date('posting_date'),
  referenceDate: date('reference_date'),
  debit: decimal('debit', { precision: 20, scale: 2 }).default('0'),
  credit: decimal('credit', { precision: 20, scale: 2 }).default('0'),
  amount: decimal('amount', { precision: 20, scale: 2 }).default('0'),
  clearanceDate: date('clearance_date'),
  isReconciled: boolean('is_reconciled').default(false),
  remarks: text('remarks'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type BankReconciliation = typeof bankReconciliations.$inferSelect;
export type NewBankReconciliation = typeof bankReconciliations.$inferInsert;
export type BankReconciliationEntry = typeof bankReconciliationEntries.$inferSelect;
export type NewBankReconciliationEntry = typeof bankReconciliationEntries.$inferInsert;


