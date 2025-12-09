import Joi from 'joi';
import { ACCOUNT_ROOT_TYPES, ACCOUNT_REPORT_TYPES } from '../../../../../config/constants';

export const createAccountSchema = Joi.object({
  accountName: Joi.string().required().min(1).max(255),
  accountNumber: Joi.string().optional().max(50),
  isGroup: Joi.boolean().optional().default(false),
  companyId: Joi.string().required(),
  rootType: Joi.string().valid(...Object.values(ACCOUNT_ROOT_TYPES)).optional(),
  reportType: Joi.string().valid(...Object.values(ACCOUNT_REPORT_TYPES)).optional(),
  accountCurrency: Joi.string().optional().max(10).default('USD'),
  parentAccountId: Joi.string().optional(),
  accountCategory: Joi.string().optional().max(100),
  accountType: Joi.string().optional().max(100),
  taxRate: Joi.number().optional().min(0).max(100),
  freezeAccount: Joi.boolean().optional().default(false),
  balanceMustBe: Joi.string().optional().max(20),
  isActive: Joi.boolean().optional().default(true),
});

export const updateAccountSchema = Joi.object({
  accountName: Joi.string().optional().min(1).max(255),
  accountNumber: Joi.string().optional().max(50),
  isGroup: Joi.boolean().optional(),
  companyId: Joi.string().optional(),
  rootType: Joi.string().valid(...Object.values(ACCOUNT_ROOT_TYPES)).optional(),
  reportType: Joi.string().valid(...Object.values(ACCOUNT_REPORT_TYPES)).optional(),
  accountCurrency: Joi.string().optional().max(10),
  parentAccountId: Joi.string().optional().allow(null),
  accountCategory: Joi.string().optional().max(100),
  accountType: Joi.string().optional().max(100),
  taxRate: Joi.number().optional().min(0).max(100),
  freezeAccount: Joi.boolean().optional(),
  balanceMustBe: Joi.string().optional().max(20),
  isActive: Joi.boolean().optional(),
});

export const getAccountParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getAccountsQuerySchema = Joi.object({
  companyId: Joi.string().allow('').optional(),
  rootType: Joi.string().valid(...Object.values(ACCOUNT_ROOT_TYPES), '').optional(),
  isGroup: Joi.alternatives().try(Joi.boolean(), Joi.string().valid('true', 'false', '')).optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
  search: Joi.string().allow('').optional(),
});

export const getAccountTreeQuerySchema = Joi.object({
  companyId: Joi.string().required(),
  rootType: Joi.string().valid(...Object.values(ACCOUNT_ROOT_TYPES)).optional(),
});

