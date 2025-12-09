import { pgTable, varchar, timestamp, boolean, integer, date, pgEnum } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies } from './company';
import { taxCategories } from './taxCategory';

export const taxRuleTypeEnum = pgEnum('tax_rule_type', ['Sales', 'Purchase']);

export const taxRules = pgTable('tax_rules', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  taxType: taxRuleTypeEnum('tax_type').default('Sales').notNull(),
  useForShoppingCart: boolean('use_for_shopping_cart').default(false).notNull(),
  salesTaxTemplate: varchar('sales_tax_template', { length: 255 }), // Link to Sales Taxes and Charges Template
  purchaseTaxTemplate: varchar('purchase_tax_template', { length: 255 }), // Link to Purchase Taxes and Charges Template
  // Filters
  customer: varchar('customer', { length: 255 }), // Link to Customer
  supplier: varchar('supplier', { length: 255 }), // Link to Supplier
  item: varchar('item', { length: 255 }), // Link to Item
  billingCity: varchar('billing_city', { length: 255 }),
  billingCounty: varchar('billing_county', { length: 255 }),
  billingState: varchar('billing_state', { length: 255 }),
  billingZipcode: varchar('billing_zipcode', { length: 255 }),
  billingCountry: varchar('billing_country', { length: 255 }), // Link to Country
  taxCategoryId: varchar('tax_category_id', { length: 255 }).references(() => taxCategories.id),
  customerGroup: varchar('customer_group', { length: 255 }), // Link to Customer Group
  supplierGroup: varchar('supplier_group', { length: 255 }), // Link to Supplier Group
  itemGroup: varchar('item_group', { length: 255 }), // Link to Item Group
  shippingCity: varchar('shipping_city', { length: 255 }),
  shippingCounty: varchar('shipping_county', { length: 255 }),
  shippingState: varchar('shipping_state', { length: 255 }),
  shippingZipcode: varchar('shipping_zipcode', { length: 255 }),
  shippingCountry: varchar('shipping_country', { length: 255 }), // Link to Country
  // Validity
  fromDate: date('from_date'),
  toDate: date('to_date'),
  // Priority
  priority: integer('priority').default(1).notNull(),
  companyId: varchar('company_id', { length: 255 }).references(() => companies.id),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export type TaxRule = typeof taxRules.$inferSelect;
export type NewTaxRule = typeof taxRules.$inferInsert;

