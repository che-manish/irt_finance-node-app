import Joi from 'joi';

export const createFinanceBookSchema = Joi.object({
  financeBookName: Joi.string().required().min(1).max(255),
});

export const updateFinanceBookSchema = Joi.object({
  financeBookName: Joi.string().optional().min(1).max(255),
});

export const getFinanceBookParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getFinanceBooksQuerySchema = Joi.object({
  search: Joi.string().allow('').optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});

