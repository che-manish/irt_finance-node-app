import Joi from 'joi';

export const createSalesTaxesAndChargesSchema = Joi.object({
  chargeType: Joi.string()
    .valid('Actual', 'On Net Total', 'On Previous Row Amount', 'On Previous Row Total', 'On Item Quantity')
    .required(),
  rowId: Joi.string().allow('').optional(),
  accountHeadId: Joi.string().required(),
  description: Joi.string().required(),
  rate: Joi.string().pattern(/^\d+(\.\d{1,6})?$/).allow('').optional(),
  costCenterId: Joi.string().allow('').optional(),
  project: Joi.string().allow('').optional(),
  includedInPrintRate: Joi.boolean().optional().default(false),
  includedInPaidAmount: Joi.boolean().optional().default(false),
});

export const createSalesTaxesAndChargesTemplateSchema = Joi.object({
  title: Joi.string().required(),
  companyId: Joi.string().required(),
  taxCategoryId: Joi.string().allow('').optional(),
  isDefault: Joi.boolean().optional().default(false),
  taxes: Joi.array().items(createSalesTaxesAndChargesSchema).min(1).required(),
});

export const updateSalesTaxesAndChargesTemplateSchema = Joi.object({
  title: Joi.string().optional(),
  companyId: Joi.string().optional(),
  taxCategoryId: Joi.string().allow('').optional(),
  isDefault: Joi.boolean().optional(),
  taxes: Joi.array().items(createSalesTaxesAndChargesSchema).min(1).optional(),
});

export const getSalesTaxesAndChargesTemplateParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getSalesTaxesAndChargesTemplatesQuerySchema = Joi.object({
  companyId: Joi.string().allow('').optional(),
  taxCategoryId: Joi.string().allow('').optional(),
  isDefault: Joi.boolean().optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});

