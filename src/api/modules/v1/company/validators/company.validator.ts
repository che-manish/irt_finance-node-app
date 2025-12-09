import Joi from 'joi';

export const createCompanySchema = Joi.object({
  name: Joi.string().required().min(1).max(255),
  companyName: Joi.string().optional().max(255),
  abbr: Joi.string().optional().max(10),
  defaultCurrency: Joi.string().optional().max(10).default('USD'),
  country: Joi.string().optional().max(100),
  isGroup: Joi.boolean().optional().default(false),
  parentCompany: Joi.string().optional(),
});

export const updateCompanySchema = Joi.object({
  name: Joi.string().optional().min(1).max(255),
  companyName: Joi.string().optional().max(255),
  abbr: Joi.string().optional().max(10),
  defaultCurrency: Joi.string().optional().max(10),
  country: Joi.string().optional().max(100),
  isGroup: Joi.boolean().optional(),
  parentCompany: Joi.string().optional().allow(null),
});

export const getCompanyParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getCompaniesQuerySchema = Joi.object({
  isGroup: Joi.alternatives().try(Joi.boolean(), Joi.string().valid('true', 'false', '')).optional(),
  parentCompany: Joi.string().allow('').optional(),
  search: Joi.string().allow('').optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});

