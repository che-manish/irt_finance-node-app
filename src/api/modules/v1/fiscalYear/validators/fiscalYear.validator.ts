import Joi from 'joi';

export const createFiscalYearSchema = Joi.object({
  year: Joi.string().required().min(1).max(10),
  yearStartDate: Joi.date().iso().required(),
  yearEndDate: Joi.date().iso().required(),
  isClosed: Joi.boolean().optional().default(false),
  autoCreatePeriods: Joi.boolean().optional().default(true),
  companyIds: Joi.array().items(Joi.string()).optional(),
});

export const updateFiscalYearSchema = Joi.object({
  year: Joi.string().optional().min(1).max(10),
  yearStartDate: Joi.date().iso().optional(),
  yearEndDate: Joi.date().iso().optional(),
  isClosed: Joi.boolean().optional(),
  autoCreatePeriods: Joi.boolean().optional(),
  companyIds: Joi.array().items(Joi.string()).optional(),
});

export const getFiscalYearParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getFiscalYearsQuerySchema = Joi.object({
  year: Joi.string().allow('').optional(),
  isClosed: Joi.alternatives().try(Joi.boolean(), Joi.string().valid('true', 'false', '')).optional(),
  search: Joi.string().allow('').optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});

