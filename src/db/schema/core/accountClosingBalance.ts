import { pgTable, varchar, timestamp, boolean, date, decimal } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies } from './company';
import { accounts } from './account';
import { costCenters } from './costCenter';
import { financeBooks } from './financeBook';

export const accountClosingBalances = pgTable('account_closing_balances', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  closingDate: date('closing_date').notNull(),
  accountId: varchar('account_id', { length: 255 }).notNull().references(() => accounts.id),
  costCenterId: varchar('cost_center_id', { length: 255 }).references(() => costCenters.id),
  debit: decimal('debit', { precision: 20, scale: 2 }).default('0').notNull(),
  credit: decimal('credit', { precision: 20, scale: 2 }).default('0').notNull(),
  accountCurrency: varchar('account_currency', { length: 10 }),
  debitInAccountCurrency: decimal('debit_in_account_currency', { precision: 20, scale: 2 }),
  creditInAccountCurrency: decimal('credit_in_account_currency', { precision: 20, scale: 2 }),
  project: varchar('project', { length: 255 }), // Link to Project
  companyId: varchar('company_id', { length: 255 }).notNull().references(() => companies.id),
  financeBookId: varchar('finance_book_id', { length: 255 }).references(() => financeBooks.id),
  periodClosingVoucher: varchar('period_closing_voucher', { length: 255 }), // Link to Period Closing Voucher
  isPeriodClosingVoucherEntry: boolean('is_period_closing_voucher_entry').default(false).notNull(),
  reportingCurrencyExchangeRate: decimal('reporting_currency_exchange_rate', { precision: 20, scale: 6 }),
  debitInReportingCurrency: decimal('debit_in_reporting_currency', { precision: 20, scale: 2 }),
  creditInReportingCurrency: decimal('credit_in_reporting_currency', { precision: 20, scale: 2 }),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export type AccountClosingBalance = typeof accountClosingBalances.$inferSelect;
export type NewAccountClosingBalance = typeof accountClosingBalances.$inferInsert;

