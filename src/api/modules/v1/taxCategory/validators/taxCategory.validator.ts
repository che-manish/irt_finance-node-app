import Joi from 'joi';

export const createTaxCategorySchema = Joi.object({
  title: Joi.string().required().min(1).max(255),
});

export const updateTaxCategorySchema = Joi.object({
  title: Joi.string().optional().min(1).max(255),
});

export const getTaxCategoryParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getTaxCategoriesQuerySchema = Joi.object({
  search: Joi.string().allow('').optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});

