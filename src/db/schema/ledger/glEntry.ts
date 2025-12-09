import { pgTable, varchar, timestamp, date, decimal, text, boolean } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies } from '../core/company';
import { accounts } from '../core/account';
import { costCenters } from '../core/costCenter';

export const glEntries = pgTable('gl_entries', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  companyId: varchar('company_id', { length: 255 }).notNull().references(() => companies.id),
  postingDate: date('posting_date').notNull(),
  accountId: varchar('account_id', { length: 255 }).notNull().references(() => accounts.id),
  partyType: varchar('party_type', { length: 50 }),
  party: varchar('party', { length: 255 }),
  costCenterId: varchar('cost_center_id', { length: 255 }).references(() => costCenters.id),
  project: varchar('project', { length: 255 }),
  fiscalYear: varchar('fiscal_year', { length: 10 }),
  voucherType: varchar('voucher_type', { length: 50 }),
  voucherNo: varchar('voucher_no', { length: 255 }),
  againstVoucherType: varchar('against_voucher_type', { length: 50 }),
  againstVoucher: varchar('against_voucher', { length: 255 }),
  accountCurrency: varchar('account_currency', { length: 10 }),
  debit: decimal('debit', { precision: 20, scale: 2 }).default('0'),
  credit: decimal('credit', { precision: 20, scale: 2 }).default('0'),
  debitInAccountCurrency: decimal('debit_in_account_currency', { precision: 20, scale: 2 }),
  creditInAccountCurrency: decimal('credit_in_account_currency', { precision: 20, scale: 2 }),
  against: text('against'),
  remarks: text('remarks'),
  isCancelled: boolean('is_cancelled').default(false),
  isOpening: varchar('is_opening', { length: 10 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type GLEntry = typeof glEntries.$inferSelect;
export type NewGLEntry = typeof glEntries.$inferInsert;

