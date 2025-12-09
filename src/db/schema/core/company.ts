import { pgTable, varchar, timestamp, boolean } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';

export const companies = pgTable('companies', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  name: varchar('name', { length: 255 }).notNull(),
  companyName: varchar('company_name', { length: 255 }),
  abbr: varchar('abbr', { length: 10 }),
  defaultCurrency: varchar('default_currency', { length: 10 }).default('USD'),
  country: varchar('country', { length: 100 }),
  isGroup: boolean('is_group').default(false),
  parentCompany: varchar('parent_company_id', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export type Company = typeof companies.$inferSelect;
export type NewCompany = typeof companies.$inferInsert;

