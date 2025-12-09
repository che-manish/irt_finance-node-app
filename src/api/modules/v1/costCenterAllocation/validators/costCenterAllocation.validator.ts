import Joi from 'joi';

export const createCostCenterAllocationPercentageSchema = Joi.object({
  costCenterId: Joi.string().required(),
  percentage: Joi.string().required().pattern(/^\d+(\.\d{1,2})?$/).custom((value, helpers) => {
    const num = parseFloat(value);
    if (num < 0 || num > 100) {
      return helpers.error('any.invalid');
    }
    return value;
  }, 'percentage validation'),
});

export const createCostCenterAllocationSchema = Joi.object({
  mainCostCenterId: Joi.string().required(),
  companyId: Joi.string().required(),
  validFrom: Joi.date().iso().required(),
  allocationPercentages: Joi.array().items(createCostCenterAllocationPercentageSchema).min(1).required(),
  amendedFrom: Joi.string().optional(),
});

export const updateCostCenterAllocationSchema = Joi.object({
  mainCostCenterId: Joi.string().optional(),
  companyId: Joi.string().optional(),
  validFrom: Joi.date().iso().optional(),
  allocationPercentages: Joi.array().items(createCostCenterAllocationPercentageSchema).min(1).optional(),
  amendedFrom: Joi.string().allow('').optional(),
});

export const getCostCenterAllocationParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getCostCenterAllocationsQuerySchema = Joi.object({
  companyId: Joi.string().allow('').optional(),
  mainCostCenterId: Joi.string().allow('').optional(),
  status: Joi.string().valid('Draft', 'Submitted', 'Cancelled', '').optional(),
  fromDate: Joi.date().iso().allow('').optional(),
  toDate: Joi.date().iso().allow('').optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});

export const submitCostCenterAllocationParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const cancelCostCenterAllocationParamsSchema = Joi.object({
  id: Joi.string().required(),
});

