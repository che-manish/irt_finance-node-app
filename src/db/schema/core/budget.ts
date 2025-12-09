import { pgTable, varchar, timestamp, date, boolean, decimal, pgEnum } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies } from './company';
import { fiscalYears } from './fiscalYear';
import { costCenters } from './costCenter';
import { accounts } from './account';

export const budgetAgainstEnum = pgEnum('budget_against', ['Cost Center', 'Project']);
export const distributionFrequencyEnum = pgEnum('distribution_frequency', ['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly']);
export const budgetActionEnum = pgEnum('budget_action', ['Stop', 'Warn', 'Ignore']);
export const budgetStatusEnum = pgEnum('budget_status', ['Draft', 'Submitted', 'Cancelled']);

export const budgets = pgTable('budgets', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  namingSeries: varchar('naming_series', { length: 50 }),
  budgetAgainst: budgetAgainstEnum('budget_against').notNull().default('Cost Center'),
  companyId: varchar('company_id', { length: 255 }).notNull().references(() => companies.id),
  costCenterId: varchar('cost_center_id', { length: 255 }).references(() => costCenters.id),
  project: varchar('project', { length: 255 }),
  accountId: varchar('account_id', { length: 255 }).notNull().references(() => accounts.id),
  fromFiscalYearId: varchar('from_fiscal_year_id', { length: 255 }).notNull().references(() => fiscalYears.id),
  toFiscalYearId: varchar('to_fiscal_year_id', { length: 255 }).notNull().references(() => fiscalYears.id),
  budgetStartDate: date('budget_start_date'),
  budgetEndDate: date('budget_end_date'),
  distributionFrequency: distributionFrequencyEnum('distribution_frequency').notNull().default('Monthly'),
  budgetAmount: decimal('budget_amount', { precision: 20, scale: 2 }).notNull(),
  distributeEqually: boolean('distribute_equally').default(true),
  applicableOnMaterialRequest: boolean('applicable_on_material_request').default(false),
  actionIfAnnualBudgetExceededOnMr: budgetActionEnum('action_if_annual_budget_exceeded_on_mr'),
  actionIfAccumulatedMonthlyBudgetExceededOnMr: budgetActionEnum('action_if_accumulated_monthly_budget_exceeded_on_mr'),
  applicableOnPurchaseOrder: boolean('applicable_on_purchase_order').default(false),
  actionIfAnnualBudgetExceededOnPo: budgetActionEnum('action_if_annual_budget_exceeded_on_po'),
  actionIfAccumulatedMonthlyBudgetExceededOnPo: budgetActionEnum('action_if_accumulated_monthly_budget_exceeded_on_po'),
  applicableOnBookingActualExpenses: boolean('applicable_on_booking_actual_expenses').default(false),
  actionIfAnnualBudgetExceeded: budgetActionEnum('action_if_annual_budget_exceeded'),
  actionIfAccumulatedMonthlyBudgetExceeded: budgetActionEnum('action_if_accumulated_monthly_budget_exceeded'),
  applicableOnCumulativeExpense: boolean('applicable_on_cumulative_expense').default(false),
  actionIfAnnualExceededOnCumulativeExpense: budgetActionEnum('action_if_annual_exceeded_on_cumulative_expense'),
  actionIfAccumulatedMonthlyExceededOnCumulativeExpense: budgetActionEnum('action_if_accumulated_monthly_exceeded_on_cumulative_expense'),
  revisionOf: varchar('revision_of', { length: 255 }),
  status: budgetStatusEnum('status').default('Draft'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export const budgetDistributions = pgTable('budget_distributions', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  budgetId: varchar('budget_id', { length: 255 }).notNull().references(() => budgets.id, { onDelete: 'cascade' }),
  fiscalYearId: varchar('fiscal_year_id', { length: 255 }).references(() => fiscalYears.id),
  month: varchar('month', { length: 20 }),
  quarter: varchar('quarter', { length: 20 }),
  halfYear: varchar('half_year', { length: 20 }),
  budgetAmount: decimal('budget_amount', { precision: 20, scale: 2 }),
  percentage: decimal('percentage', { precision: 5, scale: 2 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type Budget = typeof budgets.$inferSelect;
export type NewBudget = typeof budgets.$inferInsert;
export type BudgetDistribution = typeof budgetDistributions.$inferSelect;
export type NewBudgetDistribution = typeof budgetDistributions.$inferInsert;

