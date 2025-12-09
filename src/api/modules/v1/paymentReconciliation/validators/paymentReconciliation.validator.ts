import Joi from 'joi';

export const createPaymentReconciliationInvoiceSchema = Joi.object({
  invoiceType: Joi.string().optional().max(50),
  invoiceNumber: Joi.string().optional().max(255),
  invoiceDate: Joi.date().iso().optional(),
  amount: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  outstandingAmount: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  currency: Joi.string().optional().max(10),
  exchangeRate: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
});

export const createPaymentReconciliationPaymentSchema = Joi.object({
  referenceType: Joi.string().optional().max(50),
  referenceName: Joi.string().optional().max(255),
  referenceRow: Joi.string().optional().max(255),
  postingDate: Joi.date().iso().optional(),
  isAdvance: Joi.boolean().optional().default(false),
  amount: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  differenceAmount: Joi.alternatives().try(Joi.number(), Joi.string()).optional().default(0),
  currency: Joi.string().optional().max(10),
  exchangeRate: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  costCenterId: Joi.string().optional(),
  remarks: Joi.string().optional(),
});

export const createPaymentReconciliationAllocationSchema = Joi.object({
  invoiceType: Joi.string().optional().max(50),
  invoiceNumber: Joi.string().optional().max(255),
  invoiceDate: Joi.date().iso().optional(),
  invoiceAmount: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  invoiceOutstandingAmount: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  referenceType: Joi.string().optional().max(50),
  referenceName: Joi.string().optional().max(255),
  referenceRow: Joi.string().optional().max(255),
  allocatedAmount: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  differenceAmount: Joi.alternatives().try(Joi.number(), Joi.string()).optional().default(0),
  differenceAccountId: Joi.string().optional(),
  gainLossPostingDate: Joi.date().iso().optional(),
  debitOrCreditNotePostingDate: Joi.date().iso().optional(),
  costCenterId: Joi.string().optional(),
  remarks: Joi.string().optional(),
});

export const createPaymentReconciliationSchema = Joi.object({
  companyId: Joi.string().required(),
  partyType: Joi.string().valid('Customer', 'Supplier', 'Employee', 'Shareholder').required(),
  party: Joi.string().required().max(255),
  receivablePayableAccountId: Joi.string().required(),
  defaultAdvanceAccountId: Joi.string().optional(),
  bankCashAccountId: Joi.string().optional(),
  costCenterId: Joi.string().optional(),
  project: Joi.string().optional().max(255),
  fromInvoiceDate: Joi.date().iso().optional(),
  toInvoiceDate: Joi.date().iso().optional(),
  fromPaymentDate: Joi.date().iso().optional(),
  toPaymentDate: Joi.date().iso().optional(),
  minimumInvoiceAmount: Joi.alternatives().try(Joi.number(), Joi.string()).optional().default(0),
  maximumInvoiceAmount: Joi.alternatives().try(Joi.number(), Joi.string()).optional().default(0),
  minimumPaymentAmount: Joi.alternatives().try(Joi.number(), Joi.string()).optional().default(0),
  maximumPaymentAmount: Joi.alternatives().try(Joi.number(), Joi.string()).optional().default(0),
  invoiceLimit: Joi.number().integer().min(1).optional().default(100),
  paymentLimit: Joi.number().integer().min(1).optional().default(100),
  remarks: Joi.string().optional(),
  invoices: Joi.array().items(createPaymentReconciliationInvoiceSchema).optional(),
  payments: Joi.array().items(createPaymentReconciliationPaymentSchema).optional(),
  allocations: Joi.array().items(createPaymentReconciliationAllocationSchema).optional(),
});

export const updatePaymentReconciliationSchema = Joi.object({
  companyId: Joi.string().optional(),
  partyType: Joi.string().valid('Customer', 'Supplier', 'Employee', 'Shareholder').optional(),
  party: Joi.string().optional().max(255),
  receivablePayableAccountId: Joi.string().optional(),
  defaultAdvanceAccountId: Joi.string().optional(),
  bankCashAccountId: Joi.string().optional(),
  costCenterId: Joi.string().optional(),
  project: Joi.string().optional().max(255),
  fromInvoiceDate: Joi.date().iso().optional(),
  toInvoiceDate: Joi.date().iso().optional(),
  fromPaymentDate: Joi.date().iso().optional(),
  toPaymentDate: Joi.date().iso().optional(),
  minimumInvoiceAmount: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  maximumInvoiceAmount: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  minimumPaymentAmount: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  maximumPaymentAmount: Joi.alternatives().try(Joi.number(), Joi.string()).optional(),
  invoiceLimit: Joi.number().integer().min(1).optional(),
  paymentLimit: Joi.number().integer().min(1).optional(),
  status: Joi.string().valid('Draft', 'Reconciled', 'Cancelled').optional(),
  remarks: Joi.string().optional(),
  invoices: Joi.array().items(createPaymentReconciliationInvoiceSchema).optional(),
  payments: Joi.array().items(createPaymentReconciliationPaymentSchema).optional(),
  allocations: Joi.array().items(createPaymentReconciliationAllocationSchema).optional(),
});

export const getPaymentReconciliationParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getPaymentReconciliationsQuerySchema = Joi.object({
  companyId: Joi.string().allow('').optional(),
  partyType: Joi.string().valid('Customer', 'Supplier', 'Employee', 'Shareholder', '').optional(),
  party: Joi.string().allow('').optional(),
  receivablePayableAccountId: Joi.string().allow('').optional(),
  status: Joi.string().valid('Draft', 'Reconciled', 'Cancelled', '').optional(),
  search: Joi.string().allow('').optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
});

