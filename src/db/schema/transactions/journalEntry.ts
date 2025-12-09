import { pgTable, varchar, timestamp, date, decimal, boolean, text, pgEnum } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies } from '../core/company';
import { accounts } from '../core/account';

export const journalEntryTypeEnum = pgEnum('journal_entry_type', [
  'Journal Entry',
  'Inter Company Journal Entry',
  'Bank Entry',
  'Cash Entry',
  'Credit Card Entry',
  'Debit Note',
  'Credit Note',
  'Contra Entry',
  'Opening Entry',
  'Depreciation Entry',
]);

export const journalEntries = pgTable('journal_entries', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  namingSeries: varchar('naming_series', { length: 50 }),
  title: varchar('title', { length: 255 }),
  voucherType: journalEntryTypeEnum('voucher_type').notNull(),
  companyId: varchar('company_id', { length: 255 }).notNull().references(() => companies.id),
  postingDate: date('posting_date').notNull(), // Stored as date string 'YYYY-MM-DD'
  financeBook: varchar('finance_book', { length: 255 }),
  isSystemGenerated: boolean('is_system_generated').default(false),
  reversalOf: varchar('reversal_of', { length: 255 }),
  totalDebit: decimal('total_debit', { precision: 20, scale: 2 }).default('0'),
  totalCredit: decimal('total_credit', { precision: 20, scale: 2 }).default('0'),
  difference: decimal('difference', { precision: 20, scale: 2 }).default('0'),
  multiCurrency: boolean('multi_currency').default(false),
  totalAmountCurrency: varchar('total_amount_currency', { length: 10 }),
  totalAmount: decimal('total_amount', { precision: 20, scale: 2 }),
  userRemark: text('user_remark'),
  remark: text('remark'),
  chequeNo: varchar('cheque_no', { length: 50 }),
  chequeDate: date('cheque_date'),
  clearanceDate: date('clearance_date'),
  billNo: varchar('bill_no', { length: 50 }),
  billDate: date('bill_date'),
  dueDate: date('due_date'),
  isOpening: boolean('is_opening').default(false),
  status: varchar('status', { length: 50 }).default('Draft'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export const journalEntryAccounts = pgTable('journal_entry_accounts', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  journalEntryId: varchar('journal_entry_id', { length: 255 }).notNull().references(() => journalEntries.id, { onDelete: 'cascade' }),
  accountId: varchar('account_id', { length: 255 }).notNull().references(() => accounts.id),
  partyType: varchar('party_type', { length: 50 }),
  party: varchar('party', { length: 255 }),
  costCenterId: varchar('cost_center_id', { length: 255 }),
  project: varchar('project', { length: 255 }),
  debit: decimal('debit', { precision: 20, scale: 2 }).default('0'),
  credit: decimal('credit', { precision: 20, scale: 2 }).default('0'),
  debitInAccountCurrency: decimal('debit_in_account_currency', { precision: 20, scale: 2 }),
  creditInAccountCurrency: decimal('credit_in_account_currency', { precision: 20, scale: 2 }),
  accountCurrency: varchar('account_currency', { length: 10 }),
  exchangeRate: decimal('exchange_rate', { precision: 20, scale: 6 }).default('1'),
  referenceType: varchar('reference_type', { length: 50 }),
  referenceName: varchar('reference_name', { length: 255 }),
  referenceDueDate: date('reference_due_date'),
  referenceDetailNo: varchar('reference_detail_no', { length: 255 }),
  userRemark: text('user_remark'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type JournalEntry = typeof journalEntries.$inferSelect;
export type NewJournalEntry = typeof journalEntries.$inferInsert;
export type JournalEntryAccount = typeof journalEntryAccounts.$inferSelect;
export type NewJournalEntryAccount = typeof journalEntryAccounts.$inferInsert;

