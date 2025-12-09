import Joi from 'joi';

export const createAccountClosingBalanceSchema = Joi.object({
  closingDate: Joi.date().iso().required(),
  accountId: Joi.string().required(),
  costCenterId: Joi.string().allow('').optional(),
  debit: Joi.string().pattern(/^\d+(\.\d{1,2})?$/).optional().default('0'),
  credit: Joi.string().pattern(/^\d+(\.\d{1,2})?$/).optional().default('0'),
  accountCurrency: Joi.string().allow('').optional(),
  debitInAccountCurrency: Joi.string().pattern(/^\d+(\.\d{1,2})?$/).allow('').optional(),
  creditInAccountCurrency: Joi.string().pattern(/^\d+(\.\d{1,2})?$/).allow('').optional(),
  project: Joi.string().allow('').optional(),
  companyId: Joi.string().required(),
  financeBookId: Joi.string().allow('').optional(),
  periodClosingVoucher: Joi.string().allow('').optional(),
  isPeriodClosingVoucherEntry: Joi.boolean().optional().default(false),
  reportingCurrencyExchangeRate: Joi.string().pattern(/^\d+(\.\d{1,6})?$/).allow('').optional(),
  debitInReportingCurrency: Joi.string().pattern(/^\d+(\.\d{1,2})?$/).allow('').optional(),
  creditInReportingCurrency: Joi.string().pattern(/^\d+(\.\d{1,2})?$/).allow('').optional(),
});

export const updateAccountClosingBalanceSchema = Joi.object({
  closingDate: Joi.date().iso().optional(),
  accountId: Joi.string().optional(),
  costCenterId: Joi.string().allow('').optional(),
  debit: Joi.string().pattern(/^\d+(\.\d{1,2})?$/).allow('').optional(),
  credit: Joi.string().pattern(/^\d+(\.\d{1,2})?$/).allow('').optional(),
  accountCurrency: Joi.string().allow('').optional(),
  debitInAccountCurrency: Joi.string().pattern(/^\d+(\.\d{1,2})?$/).allow('').optional(),
  creditInAccountCurrency: Joi.string().pattern(/^\d+(\.\d{1,2})?$/).allow('').optional(),
  project: Joi.string().allow('').optional(),
  companyId: Joi.string().optional(),
  financeBookId: Joi.string().allow('').optional(),
  periodClosingVoucher: Joi.string().allow('').optional(),
  isPeriodClosingVoucherEntry: Joi.boolean().optional(),
  reportingCurrencyExchangeRate: Joi.string().pattern(/^\d+(\.\d{1,6})?$/).allow('').optional(),
  debitInReportingCurrency: Joi.string().pattern(/^\d+(\.\d{1,2})?$/).allow('').optional(),
  creditInReportingCurrency: Joi.string().pattern(/^\d+(\.\d{1,2})?$/).allow('').optional(),
});

export const getAccountClosingBalanceParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getAccountClosingBalancesQuerySchema = Joi.object({
  companyId: Joi.string().allow('').optional(),
  accountId: Joi.string().allow('').optional(),
  costCenterId: Joi.string().allow('').optional(),
  financeBookId: Joi.string().allow('').optional(),
  periodClosingVoucher: Joi.string().allow('').optional(),
  fromDate: Joi.date().iso().allow('').optional(),
  toDate: Joi.date().iso().allow('').optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});

