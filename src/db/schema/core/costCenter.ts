import { pgTable, varchar, timestamp, boolean, integer } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies } from './company';

export const costCenters = pgTable('cost_centers', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  name: varchar('name', { length: 255 }).notNull(),
  costCenterNumber: varchar('cost_center_number', { length: 50 }),
  companyId: varchar('company_id', { length: 255 }).notNull().references(() => companies.id),
  parentCostCenterId: varchar('parent_cost_center_id', { length: 255 }),
  isGroup: boolean('is_group').default(false),
  isActive: boolean('is_active').default(true).notNull(),
  lft: integer('lft'),
  rgt: integer('rgt'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export type CostCenter = typeof costCenters.$inferSelect;
export type NewCostCenter = typeof costCenters.$inferInsert;

