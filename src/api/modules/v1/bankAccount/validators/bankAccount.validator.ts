import Joi from 'joi';

export const createBankAccountSchema = Joi.object({
  accountName: Joi.string().required().min(1).max(255),
  accountId: Joi.string().optional(),
  bank: Joi.string().optional().max(255),
  accountType: Joi.string().optional().max(100),
  accountSubtype: Joi.string().optional().max(100),
  isActive: Joi.boolean().optional().default(true),
  isDefault: Joi.boolean().optional().default(false),
  isCompanyAccount: Joi.boolean().optional().default(false),
  companyId: Joi.string().optional(),
  partyType: Joi.string().optional().max(50),
  party: Joi.string().optional().max(255),
  iban: Joi.string().optional().max(50),
  branchCode: Joi.string().optional().max(50),
  bankAccountNo: Joi.string().optional().max(100),
  integrationId: Joi.string().optional().max(255),
  lastIntegrationDate: Joi.date().iso().optional(),
  mask: Joi.string().optional().max(100),
});

export const updateBankAccountSchema = Joi.object({
  accountName: Joi.string().optional().min(1).max(255),
  accountId: Joi.string().optional(),
  bank: Joi.string().optional().max(255),
  accountType: Joi.string().optional().max(100),
  accountSubtype: Joi.string().optional().max(100),
  isActive: Joi.boolean().optional(),
  isDefault: Joi.boolean().optional(),
  isCompanyAccount: Joi.boolean().optional(),
  companyId: Joi.string().optional(),
  partyType: Joi.string().optional().max(50),
  party: Joi.string().optional().max(255),
  iban: Joi.string().optional().max(50),
  branchCode: Joi.string().optional().max(50),
  bankAccountNo: Joi.string().optional().max(100),
  integrationId: Joi.string().optional().max(255),
  lastIntegrationDate: Joi.date().iso().optional(),
  mask: Joi.string().optional().max(100),
});

export const getBankAccountParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getBankAccountsQuerySchema = Joi.object({
  companyId: Joi.string().allow('').optional(),
  partyType: Joi.string().allow('').optional(),
  party: Joi.string().allow('').optional(),
  isCompanyAccount: Joi.alternatives().try(Joi.boolean(), Joi.string().valid('true', 'false', '')).optional(),
  isDefault: Joi.alternatives().try(Joi.boolean(), Joi.string().valid('true', 'false', '')).optional(),
  isActive: Joi.alternatives().try(Joi.boolean(), Joi.string().valid('true', 'false', '')).optional(),
  search: Joi.string().allow('').optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});

