import Joi from 'joi';

export const createBankReconciliationEntrySchema = Joi.object({
  voucherType: Joi.string().required().max(50),
  voucherNo: Joi.string().required().max(255),
  postingDate: Joi.date().iso().optional(),
  referenceDate: Joi.date().iso().optional(),
  debit: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  credit: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  amount: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  clearanceDate: Joi.date().iso().optional(),
  isReconciled: Joi.boolean().optional().default(false),
  remarks: Joi.string().optional(),
});

export const createBankReconciliationSchema = Joi.object({
  companyId: Joi.string().required(),
  bankAccountId: Joi.string().required(),
  accountId: Joi.string().required(),
  fromDate: Joi.date().iso().required(),
  toDate: Joi.date().iso().required(),
  accountOpeningBalance: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  bankStatementClosingBalance: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  accountCurrency: Joi.string().optional().max(10),
  filterByReferenceDate: Joi.boolean().optional().default(false),
  fromReferenceDate: Joi.date().iso().optional(),
  toReferenceDate: Joi.date().iso().optional(),
  remarks: Joi.string().optional(),
  entries: Joi.array().items(createBankReconciliationEntrySchema).optional(),
});

export const updateBankReconciliationSchema = Joi.object({
  companyId: Joi.string().optional(),
  bankAccountId: Joi.string().optional(),
  accountId: Joi.string().optional(),
  fromDate: Joi.date().iso().optional(),
  toDate: Joi.date().iso().optional(),
  accountOpeningBalance: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  bankStatementClosingBalance: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  accountCurrency: Joi.string().optional().max(10),
  filterByReferenceDate: Joi.boolean().optional(),
  fromReferenceDate: Joi.date().iso().optional(),
  toReferenceDate: Joi.date().iso().optional(),
  status: Joi.string().optional().valid('Draft', 'Reconciled', 'Cancelled'),
  remarks: Joi.string().optional(),
  entries: Joi.array().items(createBankReconciliationEntrySchema).optional(),
});

export const getBankReconciliationParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getBankReconciliationsQuerySchema = Joi.object({
  companyId: Joi.string().allow('').optional(),
  bankAccountId: Joi.string().allow('').optional(),
  status: Joi.string().allow('').optional(),
  fromDate: Joi.alternatives().try(Joi.date().iso(), Joi.string().allow('')).optional(),
  toDate: Joi.alternatives().try(Joi.date().iso(), Joi.string().allow('')).optional(),
  search: Joi.string().allow('').optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});


