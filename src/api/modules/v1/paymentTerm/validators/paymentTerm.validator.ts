import Joi from 'joi';

export const createPaymentTermSchema = Joi.object({
  paymentTermName: Joi.string().required().min(1).max(255),
  invoicePortion: Joi.alternatives().try(Joi.number().min(0).max(100), Joi.string()).required(),
  modeOfPayment: Joi.string().optional().max(255),
  dueDateBasedOn: Joi.string()
    .valid('Day(s) after invoice date', 'Day(s) after the end of the invoice month', 'Month(s) after the end of the invoice month')
    .required(),
  creditDays: Joi.number().integer().min(0).optional(),
  creditMonths: Joi.number().integer().min(0).optional(),
  discountType: Joi.string().valid('Percentage', 'Amount').optional().default('Percentage'),
  discount: Joi.alternatives().try(Joi.number().min(0), Joi.string()).optional(),
  discountValidityBasedOn: Joi.string()
    .valid('Day(s) after invoice date', 'Day(s) after the end of the invoice month', 'Month(s) after the end of the invoice month')
    .optional(),
  discountValidity: Joi.number().integer().min(0).optional(),
  description: Joi.string().optional(),
});

export const updatePaymentTermSchema = Joi.object({
  paymentTermName: Joi.string().optional().min(1).max(255),
  invoicePortion: Joi.alternatives().try(Joi.number().min(0).max(100), Joi.string()).optional(),
  modeOfPayment: Joi.string().optional().max(255),
  dueDateBasedOn: Joi.string()
    .valid('Day(s) after invoice date', 'Day(s) after the end of the invoice month', 'Month(s) after the end of the invoice month')
    .optional(),
  creditDays: Joi.number().integer().min(0).optional(),
  creditMonths: Joi.number().integer().min(0).optional(),
  discountType: Joi.string().valid('Percentage', 'Amount').optional(),
  discount: Joi.alternatives().try(Joi.number().min(0), Joi.string()).optional(),
  discountValidityBasedOn: Joi.string()
    .valid('Day(s) after invoice date', 'Day(s) after the end of the invoice month', 'Month(s) after the end of the invoice month')
    .optional(),
  discountValidity: Joi.number().integer().min(0).optional(),
  description: Joi.string().optional(),
});

export const getPaymentTermParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getPaymentTermsQuerySchema = Joi.object({
  search: Joi.string().allow('').optional(),
  dueDateBasedOn: Joi.string()
    .valid('Day(s) after invoice date', 'Day(s) after the end of the invoice month', 'Month(s) after the end of the invoice month', '')
    .optional(),
  discountType: Joi.string().valid('Percentage', 'Amount', '').optional(),
  modeOfPayment: Joi.string().allow('').optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});

