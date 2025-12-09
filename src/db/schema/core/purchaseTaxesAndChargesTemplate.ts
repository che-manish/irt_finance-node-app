import { pgTable, varchar, timestamp, boolean, pgEnum } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies } from './company';
import { accounts } from './account';
import { costCenters } from './costCenter';
import { taxCategories } from './taxCategory';

export const purchaseChargeTypeEnum = pgEnum('purchase_charge_type', [
  'Actual',
  'On Net Total',
  'On Previous Row Amount',
  'On Previous Row Total',
  'On Item Quantity',
]);

export const purchaseTaxesAndChargesTemplates = pgTable('purchase_taxes_and_charges_templates', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  title: varchar('title', { length: 255 }).notNull(),
  companyId: varchar('company_id', { length: 255 }).notNull().references(() => companies.id),
  taxCategoryId: varchar('tax_category_id', { length: 255 }).references(() => taxCategories.id),
  isDefault: boolean('is_default').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(), // Replaces 'disabled' field
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export const purchaseTaxesAndCharges = pgTable('purchase_taxes_and_charges', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  purchaseTaxesAndChargesTemplateId: varchar('purchase_taxes_and_charges_template_id', { length: 255 })
    .notNull()
    .references(() => purchaseTaxesAndChargesTemplates.id, { onDelete: 'cascade' }),
  chargeType: purchaseChargeTypeEnum('charge_type').notNull(),
  rowId: varchar('row_id', { length: 10 }), // Reference row number for "On Previous Row" types
  accountHeadId: varchar('account_head_id', { length: 255 }).notNull().references(() => accounts.id),
  description: varchar('description', { length: 500 }).notNull(),
  rate: varchar('rate', { length: 20 }), // Tax rate as decimal string
  costCenterId: varchar('cost_center_id', { length: 255 }).references(() => costCenters.id),
  project: varchar('project', { length: 255 }), // Link to Project
  includedInPrintRate: boolean('included_in_print_rate').default(false).notNull(),
  includedInPaidAmount: boolean('included_in_paid_amount').default(false).notNull(),
  setByItemTaxTemplate: boolean('set_by_item_tax_template').default(false).notNull(),
  // Calculated fields (read-only, computed in transactions)
  accountCurrency: varchar('account_currency', { length: 10 }),
  netAmount: varchar('net_amount', { length: 20 }), // Decimal as string
  taxAmount: varchar('tax_amount', { length: 20 }), // Decimal as string
  taxAmountAfterDiscountAmount: varchar('tax_amount_after_discount_amount', { length: 20 }), // Decimal as string
  total: varchar('total', { length: 20 }), // Decimal as string
  baseNetAmount: varchar('base_net_amount', { length: 20 }), // Decimal as string
  baseTaxAmount: varchar('base_tax_amount', { length: 20 }), // Decimal as string
  baseTaxAmountAfterDiscountAmount: varchar('base_tax_amount_after_discount_amount', { length: 20 }), // Decimal as string
  baseTotal: varchar('base_total', { length: 20 }), // Decimal as string
  dontRecomputeTax: boolean('dont_recompute_tax').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type PurchaseTaxesAndChargesTemplate = typeof purchaseTaxesAndChargesTemplates.$inferSelect;
export type NewPurchaseTaxesAndChargesTemplate = typeof purchaseTaxesAndChargesTemplates.$inferInsert;
export type PurchaseTaxesAndCharges = typeof purchaseTaxesAndCharges.$inferSelect;
export type NewPurchaseTaxesAndCharges = typeof purchaseTaxesAndCharges.$inferInsert;

