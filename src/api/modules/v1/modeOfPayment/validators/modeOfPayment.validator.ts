import Joi from 'joi';

export const createModeOfPaymentAccountSchema = Joi.object({
  companyId: Joi.string().required(),
  defaultAccountId: Joi.string().required(),
});

export const createModeOfPaymentSchema = Joi.object({
  modeOfPayment: Joi.string().required().min(1).max(255),
  enabled: Joi.boolean().optional().default(true),
  type: Joi.string().valid('Cash', 'Bank', 'General', 'Phone').optional(),
  accounts: Joi.array().items(createModeOfPaymentAccountSchema).optional(),
});

export const updateModeOfPaymentSchema = Joi.object({
  modeOfPayment: Joi.string().optional().min(1).max(255),
  enabled: Joi.boolean().optional(),
  type: Joi.string().valid('Cash', 'Bank', 'General', 'Phone').optional(),
  accounts: Joi.array().items(createModeOfPaymentAccountSchema).optional(),
});

export const getModeOfPaymentParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getModeOfPaymentsQuerySchema = Joi.object({
  search: Joi.string().allow('').optional(),
  type: Joi.string().valid('Cash', 'Bank', 'General', 'Phone', '').optional(),
  enabled: Joi.alternatives().try(Joi.boolean(), Joi.string().valid('true', 'false', '')).optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});

