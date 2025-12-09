import { pgTable, varchar, timestamp, boolean } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';

export const taxCategories = pgTable('tax_categories', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  title: varchar('title', { length: 255 }).notNull().unique(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export type TaxCategory = typeof taxCategories.$inferSelect;
export type NewTaxCategory = typeof taxCategories.$inferInsert;

