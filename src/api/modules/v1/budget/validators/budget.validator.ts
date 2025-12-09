import Joi from 'joi';

export const createBudgetDistributionSchema = Joi.object({
  fiscalYearId: Joi.string().optional(),
  month: Joi.string().optional().max(20),
  quarter: Joi.string().optional().max(20),
  halfYear: Joi.string().optional().max(20),
  budgetAmount: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  percentage: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
});

export const createBudgetSchema = Joi.object({
  namingSeries: Joi.string().optional().max(50),
  budgetAgainst: Joi.string().valid('Cost Center', 'Project').required(),
  companyId: Joi.string().required(),
  costCenterId: Joi.string().optional(),
  project: Joi.string().optional().max(255),
  accountId: Joi.string().required(),
  fromFiscalYearId: Joi.string().required(),
  toFiscalYearId: Joi.string().required(),
  distributionFrequency: Joi.string().valid('Monthly', 'Quarterly', 'Half-Yearly', 'Yearly').required(),
  budgetAmount: Joi.alternatives().try(Joi.number().positive(), Joi.string()).required(),
  distributeEqually: Joi.boolean().optional().default(true),
  applicableOnMaterialRequest: Joi.boolean().optional().default(false),
  actionIfAnnualBudgetExceededOnMr: Joi.string().valid('Stop', 'Warn', 'Ignore').optional(),
  actionIfAccumulatedMonthlyBudgetExceededOnMr: Joi.string().valid('Stop', 'Warn', 'Ignore').optional(),
  applicableOnPurchaseOrder: Joi.boolean().optional().default(false),
  actionIfAnnualBudgetExceededOnPo: Joi.string().valid('Stop', 'Warn', 'Ignore').optional(),
  actionIfAccumulatedMonthlyBudgetExceededOnPo: Joi.string().valid('Stop', 'Warn', 'Ignore').optional(),
  applicableOnBookingActualExpenses: Joi.boolean().optional().default(false),
  actionIfAnnualBudgetExceeded: Joi.string().valid('Stop', 'Warn', 'Ignore').optional(),
  actionIfAccumulatedMonthlyBudgetExceeded: Joi.string().valid('Stop', 'Warn', 'Ignore').optional(),
  applicableOnCumulativeExpense: Joi.boolean().optional().default(false),
  actionIfAnnualExceededOnCumulativeExpense: Joi.string().valid('Stop', 'Warn', 'Ignore').optional(),
  actionIfAccumulatedMonthlyExceededOnCumulativeExpense: Joi.string().valid('Stop', 'Warn', 'Ignore').optional(),
  revisionOf: Joi.string().optional().max(255),
  distributions: Joi.array().items(createBudgetDistributionSchema).optional(),
});

export const updateBudgetSchema = Joi.object({
  namingSeries: Joi.string().optional().max(50),
  budgetAgainst: Joi.string().valid('Cost Center', 'Project').optional(),
  companyId: Joi.string().optional(),
  costCenterId: Joi.string().optional(),
  project: Joi.string().optional().max(255),
  accountId: Joi.string().optional(),
  fromFiscalYearId: Joi.string().optional(),
  toFiscalYearId: Joi.string().optional(),
  distributionFrequency: Joi.string().valid('Monthly', 'Quarterly', 'Half-Yearly', 'Yearly').optional(),
  budgetAmount: Joi.alternatives().try(Joi.number().positive(), Joi.string()).optional(),
  distributeEqually: Joi.boolean().optional(),
  applicableOnMaterialRequest: Joi.boolean().optional(),
  actionIfAnnualBudgetExceededOnMr: Joi.string().valid('Stop', 'Warn', 'Ignore').optional(),
  actionIfAccumulatedMonthlyBudgetExceededOnMr: Joi.string().valid('Stop', 'Warn', 'Ignore').optional(),
  applicableOnPurchaseOrder: Joi.boolean().optional(),
  actionIfAnnualBudgetExceededOnPo: Joi.string().valid('Stop', 'Warn', 'Ignore').optional(),
  actionIfAccumulatedMonthlyBudgetExceededOnPo: Joi.string().valid('Stop', 'Warn', 'Ignore').optional(),
  applicableOnBookingActualExpenses: Joi.boolean().optional(),
  actionIfAnnualBudgetExceeded: Joi.string().valid('Stop', 'Warn', 'Ignore').optional(),
  actionIfAccumulatedMonthlyBudgetExceeded: Joi.string().valid('Stop', 'Warn', 'Ignore').optional(),
  applicableOnCumulativeExpense: Joi.boolean().optional(),
  actionIfAnnualExceededOnCumulativeExpense: Joi.string().valid('Stop', 'Warn', 'Ignore').optional(),
  actionIfAccumulatedMonthlyExceededOnCumulativeExpense: Joi.string().valid('Stop', 'Warn', 'Ignore').optional(),
  revisionOf: Joi.string().optional().max(255),
  status: Joi.string().valid('Draft', 'Submitted', 'Cancelled').optional(),
  distributions: Joi.array().items(createBudgetDistributionSchema).optional(),
});

export const getBudgetParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getBudgetsQuerySchema = Joi.object({
  companyId: Joi.string().allow('').optional(),
  budgetAgainst: Joi.string().valid('Cost Center', 'Project', '').optional(),
  costCenterId: Joi.string().allow('').optional(),
  project: Joi.string().allow('').optional(),
  accountId: Joi.string().allow('').optional(),
  fromFiscalYearId: Joi.string().allow('').optional(),
  toFiscalYearId: Joi.string().allow('').optional(),
  status: Joi.string().valid('Draft', 'Submitted', 'Cancelled', '').optional(),
  search: Joi.string().allow('').optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});

