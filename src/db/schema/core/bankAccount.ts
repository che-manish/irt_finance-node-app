import { pgTable, varchar, timestamp, boolean } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies } from './company';
import { accounts } from './account';

export const bankAccounts = pgTable('bank_accounts', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  accountName: varchar('account_name', { length: 255 }).notNull(),
  accountId: varchar('account_id', { length: 255 }).references(() => accounts.id), // Company Account
  bank: varchar('bank', { length: 255 }), // Bank name or ID
  accountType: varchar('account_type', { length: 100 }), // Bank Account Type
  accountSubtype: varchar('account_subtype', { length: 100 }), // Bank Account Subtype
  isActive: boolean('is_active').default(true).notNull(),
  isDefault: boolean('is_default').default(false),
  isCompanyAccount: boolean('is_company_account').default(false),
  companyId: varchar('company_id', { length: 255 }).references(() => companies.id),
  partyType: varchar('party_type', { length: 50 }), // Customer, Supplier, Employee, etc.
  party: varchar('party', { length: 255 }), // Dynamic link to party
  iban: varchar('iban', { length: 50 }),
  branchCode: varchar('branch_code', { length: 50 }),
  bankAccountNo: varchar('bank_account_no', { length: 100 }),
  integrationId: varchar('integration_id', { length: 255 }),
  lastIntegrationDate: timestamp('last_integration_date'),
  mask: varchar('mask', { length: 100 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export type BankAccount = typeof bankAccounts.$inferSelect;
export type NewBankAccount = typeof bankAccounts.$inferInsert;

