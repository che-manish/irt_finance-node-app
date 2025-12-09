import { pgTable, varchar, timestamp, boolean, integer, decimal, pgEnum } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies } from './company';

export const accountRootTypeEnum = pgEnum('account_root_type', ['Asset', 'Liability', 'Income', 'Expense', 'Equity']);
export const accountReportTypeEnum = pgEnum('account_report_type', ['Balance Sheet', 'Profit and Loss']);

export const accounts = pgTable('accounts', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  accountName: varchar('account_name', { length: 255 }).notNull(),
  accountNumber: varchar('account_number', { length: 50 }),
  isGroup: boolean('is_group').default(false).notNull(),
  companyId: varchar('company_id', { length: 255 }).notNull().references(() => companies.id),
  rootType: accountRootTypeEnum('root_type'),
  reportType: accountReportTypeEnum('report_type'),
  accountCurrency: varchar('account_currency', { length: 10 }).default('USD'),
  parentAccountId: varchar('parent_account_id', { length: 255 }),
  accountCategory: varchar('account_category', { length: 100 }),
  accountType: varchar('account_type', { length: 100 }),
  taxRate: decimal('tax_rate', { precision: 10, scale: 2 }),
  freezeAccount: boolean('freeze_account').default(false),
  balanceMustBe: varchar('balance_must_be', { length: 20 }),
  lft: integer('lft'),
  rgt: integer('rgt'),
  oldParent: varchar('old_parent', { length: 255 }),
  includeInGross: boolean('include_in_gross').default(false),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;

