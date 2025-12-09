import { pgTable, varchar, timestamp, boolean, date, decimal, pgEnum } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies } from './company';
import { costCenters } from './costCenter';

export const costCenterAllocationStatusEnum = pgEnum('cost_center_allocation_status', ['Draft', 'Submitted', 'Cancelled']);

export const costCenterAllocations = pgTable('cost_center_allocations', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  mainCostCenterId: varchar('main_cost_center_id', { length: 255 }).notNull().references(() => costCenters.id),
  companyId: varchar('company_id', { length: 255 }).notNull().references(() => companies.id),
  validFrom: date('valid_from').notNull(),
  status: costCenterAllocationStatusEnum('status').default('Draft').notNull(),
  amendedFrom: varchar('amended_from', { length: 255 }), // Reference to another Cost Center Allocation
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export const costCenterAllocationPercentages = pgTable('cost_center_allocation_percentages', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  costCenterAllocationId: varchar('cost_center_allocation_id', { length: 255 }).notNull().references(() => costCenterAllocations.id, { onDelete: 'cascade' }),
  costCenterId: varchar('cost_center_id', { length: 255 }).notNull().references(() => costCenters.id),
  percentage: decimal('percentage', { precision: 5, scale: 2 }).notNull(), // Percentage (0-100)
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type CostCenterAllocation = typeof costCenterAllocations.$inferSelect;
export type NewCostCenterAllocation = typeof costCenterAllocations.$inferInsert;
export type CostCenterAllocationPercentage = typeof costCenterAllocationPercentages.$inferSelect;
export type NewCostCenterAllocationPercentage = typeof costCenterAllocationPercentages.$inferInsert;

