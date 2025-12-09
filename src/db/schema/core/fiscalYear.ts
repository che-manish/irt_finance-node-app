import { pgTable, varchar, timestamp, date, boolean } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies } from './company';

export const fiscalYears = pgTable('fiscal_years', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  year: varchar('year', { length: 10 }).notNull(),
  yearStartDate: date('year_start_date').notNull(),
  yearEndDate: date('year_end_date').notNull(),
  isClosed: boolean('is_closed').default(false),
  autoCreatePeriods: boolean('auto_create_periods').default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export const fiscalYearCompanies = pgTable('fiscal_year_companies', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  fiscalYearId: varchar('fiscal_year_id', { length: 255 }).notNull().references(() => fiscalYears.id),
  companyId: varchar('company_id', { length: 255 }).notNull().references(() => companies.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type FiscalYear = typeof fiscalYears.$inferSelect;
export type NewFiscalYear = typeof fiscalYears.$inferInsert;
export type FiscalYearCompany = typeof fiscalYearCompanies.$inferSelect;
export type NewFiscalYearCompany = typeof fiscalYearCompanies.$inferInsert;

