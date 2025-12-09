import { pgTable, varchar, timestamp, boolean, pgEnum } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies } from './company';
import { accounts } from './account';

export const modeOfPaymentTypeEnum = pgEnum('mode_of_payment_type', ['Cash', 'Bank', 'General', 'Phone']);

export const modesOfPayment = pgTable('mode_of_payments', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  modeOfPayment: varchar('mode_of_payment', { length: 255 }).notNull().unique(),
  enabled: boolean('enabled').default(true).notNull(),
  type: modeOfPaymentTypeEnum('type'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export const modeOfPaymentAccounts = pgTable('mode_of_payment_accounts', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  modeOfPaymentId: varchar('mode_of_payment_id', { length: 255 }).notNull().references(() => modesOfPayment.id, { onDelete: 'cascade' }),
  companyId: varchar('company_id', { length: 255 }).notNull().references(() => companies.id),
  defaultAccountId: varchar('default_account_id', { length: 255 }).notNull().references(() => accounts.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type ModeOfPayment = typeof modesOfPayment.$inferSelect;
export type NewModeOfPayment = typeof modesOfPayment.$inferInsert;
export type ModeOfPaymentAccount = typeof modeOfPaymentAccounts.$inferSelect;
export type NewModeOfPaymentAccount = typeof modeOfPaymentAccounts.$inferInsert;

