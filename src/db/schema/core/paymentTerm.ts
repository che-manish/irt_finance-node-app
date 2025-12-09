import { pgTable, varchar, timestamp, decimal, integer, text, boolean, pgEnum } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';

export const dueDateBasedOnEnum = pgEnum('due_date_based_on', [
  'Day(s) after invoice date',
  'Day(s) after the end of the invoice month',
  'Month(s) after the end of the invoice month',
]);

export const discountTypeEnum = pgEnum('discount_type', ['Percentage', 'Amount']);

export const paymentTerms = pgTable('payment_terms', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  paymentTermName: varchar('payment_term_name', { length: 255 }).notNull().unique(),
  invoicePortion: decimal('invoice_portion', { precision: 5, scale: 2 }).notNull(), // Percentage
  modeOfPayment: varchar('mode_of_payment', { length: 255 }), // Link to Mode of Payment (will be created later)
  dueDateBasedOn: dueDateBasedOnEnum('due_date_based_on').notNull(),
  creditDays: integer('credit_days'),
  creditMonths: integer('credit_months'),
  discountType: discountTypeEnum('discount_type').default('Percentage'),
  discount: decimal('discount', { precision: 10, scale: 2 }),
  discountValidityBasedOn: dueDateBasedOnEnum('discount_validity_based_on'),
  discountValidity: integer('discount_validity'),
  description: text('description'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export type PaymentTerm = typeof paymentTerms.$inferSelect;
export type NewPaymentTerm = typeof paymentTerms.$inferInsert;

