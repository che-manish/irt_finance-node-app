import Joi from 'joi';

export const createTaxRuleSchema = Joi.object({
  taxType: Joi.string().valid('Sales', 'Purchase').required(),
  useForShoppingCart: Joi.boolean().optional().default(false),
  salesTaxTemplate: Joi.string().optional(),
  purchaseTaxTemplate: Joi.string().optional(),
  customer: Joi.string().optional(),
  supplier: Joi.string().optional(),
  item: Joi.string().optional(),
  billingCity: Joi.string().allow('').optional(),
  billingCounty: Joi.string().allow('').optional(),
  billingState: Joi.string().allow('').optional(),
  billingZipcode: Joi.string().allow('').optional(),
  billingCountry: Joi.string().allow('').optional(),
  taxCategoryId: Joi.string().allow('').optional(),
  customerGroup: Joi.string().optional(),
  supplierGroup: Joi.string().optional(),
  itemGroup: Joi.string().optional(),
  shippingCity: Joi.string().allow('').optional(),
  shippingCounty: Joi.string().allow('').optional(),
  shippingState: Joi.string().allow('').optional(),
  shippingZipcode: Joi.string().allow('').optional(),
  shippingCountry: Joi.string().allow('').optional(),
  fromDate: Joi.date().iso().allow('').optional(),
  toDate: Joi.date().iso().allow('').optional(),
  priority: Joi.number().integer().min(1).optional().default(1),
  companyId: Joi.string().allow('').optional(),
});

export const updateTaxRuleSchema = Joi.object({
  taxType: Joi.string().valid('Sales', 'Purchase').optional(),
  useForShoppingCart: Joi.boolean().optional(),
  salesTaxTemplate: Joi.string().allow('').optional(),
  purchaseTaxTemplate: Joi.string().allow('').optional(),
  customer: Joi.string().allow('').optional(),
  supplier: Joi.string().allow('').optional(),
  item: Joi.string().allow('').optional(),
  billingCity: Joi.string().allow('').optional(),
  billingCounty: Joi.string().allow('').optional(),
  billingState: Joi.string().allow('').optional(),
  billingZipcode: Joi.string().allow('').optional(),
  billingCountry: Joi.string().allow('').optional(),
  taxCategoryId: Joi.string().allow('').optional(),
  customerGroup: Joi.string().allow('').optional(),
  supplierGroup: Joi.string().allow('').optional(),
  itemGroup: Joi.string().allow('').optional(),
  shippingCity: Joi.string().allow('').optional(),
  shippingCounty: Joi.string().allow('').optional(),
  shippingState: Joi.string().allow('').optional(),
  shippingZipcode: Joi.string().allow('').optional(),
  shippingCountry: Joi.string().allow('').optional(),
  fromDate: Joi.date().iso().allow('').optional(),
  toDate: Joi.date().iso().allow('').optional(),
  priority: Joi.number().integer().min(1).optional(),
  companyId: Joi.string().allow('').optional(),
});

export const getTaxRuleParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getTaxRulesQuerySchema = Joi.object({
  taxType: Joi.string().valid('Sales', 'Purchase', '').optional(),
  companyId: Joi.string().allow('').optional(),
  taxCategoryId: Joi.string().allow('').optional(),
  search: Joi.string().allow('').optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});

