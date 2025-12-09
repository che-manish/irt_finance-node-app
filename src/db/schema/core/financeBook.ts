import { pgTable, varchar, timestamp, boolean } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';

export const financeBooks = pgTable('finance_books', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  financeBookName: varchar('finance_book_name', { length: 255 }).notNull().unique(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export type FinanceBook = typeof financeBooks.$inferSelect;
export type NewFinanceBook = typeof financeBooks.$inferInsert;

