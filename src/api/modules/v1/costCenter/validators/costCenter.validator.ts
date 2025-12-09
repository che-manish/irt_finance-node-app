import Joi from 'joi';

export const createCostCenterSchema = Joi.object({
  name: Joi.string().required().min(1).max(255),
  costCenterNumber: Joi.string().optional().max(50),
  companyId: Joi.string().required(),
  parentCostCenterId: Joi.string().optional(),
  isGroup: Joi.boolean().optional().default(false),
  isActive: Joi.boolean().optional().default(true),
});

export const updateCostCenterSchema = Joi.object({
  name: Joi.string().optional().min(1).max(255),
  costCenterNumber: Joi.string().optional().max(50),
  companyId: Joi.string().optional(),
  parentCostCenterId: Joi.string().optional().allow(null),
  isGroup: Joi.boolean().optional(),
  isActive: Joi.boolean().optional(),
});

export const getCostCenterParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getCostCentersQuerySchema = Joi.object({
  companyId: Joi.string().allow('').optional(),
  parentCostCenterId: Joi.string().allow('').optional(),
  isGroup: Joi.alternatives().try(Joi.boolean(), Joi.string().valid('true', 'false', '')).optional(),
  isActive: Joi.alternatives().try(Joi.boolean(), Joi.string().valid('true', 'false', '')).optional(),
  search: Joi.string().allow('').optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});

