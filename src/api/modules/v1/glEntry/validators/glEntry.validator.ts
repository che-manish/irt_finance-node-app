import Joi from 'joi';

export const createGLEntrySchema = Joi.object({
  companyId: Joi.string().required(),
  postingDate: Joi.date().iso().required(),
  accountId: Joi.string().required(),
  partyType: Joi.string().optional().max(50),
  party: Joi.string().optional().max(255),
  costCenterId: Joi.string().optional(),
  project: Joi.string().optional().max(255),
  fiscalYear: Joi.string().optional().max(10),
  voucherType: Joi.string().required().max(50),
  voucherNo: Joi.string().required().max(255),
  againstVoucherType: Joi.string().optional().max(50),
  againstVoucher: Joi.string().optional().max(255),
  accountCurrency: Joi.string().optional().max(10),
  debit: Joi.alternatives().try(Joi.number(), Joi.string()).required(),
  credit: Joi.alternatives().try(Joi.number(), Joi.string()).required(),
  debitInAccountCurrency: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  creditInAccountCurrency: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  against: Joi.string().optional(),
  remarks: Joi.string().optional(),
  isOpening: Joi.string().optional().max(10),
});

export const updateGLEntrySchema = Joi.object({
  companyId: Joi.string().optional(),
  postingDate: Joi.date().iso().optional(),
  accountId: Joi.string().optional(),
  partyType: Joi.string().optional().max(50),
  party: Joi.string().optional().max(255),
  costCenterId: Joi.string().optional(),
  project: Joi.string().optional().max(255),
  fiscalYear: Joi.string().optional().max(10),
  voucherType: Joi.string().optional().max(50),
  voucherNo: Joi.string().optional().max(255),
  againstVoucherType: Joi.string().optional().max(50),
  againstVoucher: Joi.string().optional().max(255),
  accountCurrency: Joi.string().optional().max(10),
  debit: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  credit: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  debitInAccountCurrency: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  creditInAccountCurrency: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  against: Joi.string().optional(),
  remarks: Joi.string().optional(),
  isOpening: Joi.string().optional().max(10),
});

export const getGLEntryParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getGLEntriesQuerySchema = Joi.object({
  companyId: Joi.string().allow('').optional(),
  accountId: Joi.string().allow('').optional(),
  voucherType: Joi.string().allow('').optional(),
  voucherNo: Joi.string().allow('').optional(),
  fromDate: Joi.alternatives().try(Joi.date().iso(), Joi.string().allow('')).optional(),
  toDate: Joi.alternatives().try(Joi.date().iso(), Joi.string().allow('')).optional(),
  isCancelled: Joi.alternatives().try(Joi.boolean(), Joi.string().valid('true', 'false', '')).optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});

