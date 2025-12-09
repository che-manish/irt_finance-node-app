import Joi from 'joi';

const purchaseInvoiceItemSchema = Joi.object({
  itemCode: Joi.string().required(),
  itemName: Joi.string().optional(),
  description: Joi.string().optional(),
  qty: Joi.number().required().min(0),
  uom: Joi.string().optional(),
  rate: Joi.number().required().min(0),
  discountPercentage: Joi.number().optional().min(0).max(100),
  discountAmount: Joi.number().optional().min(0),
  expenseAccount: Joi.string().optional(),
  costCenterId: Joi.string().optional(),
  project: Joi.string().optional(),
  purchaseOrder: Joi.string().optional(),
  purchaseOrderItem: Joi.string().optional(),
  purchaseReceipt: Joi.string().optional(),
  purchaseReceiptItem: Joi.string().optional(),
  warehouse: Joi.string().optional(),
});

export const createPurchaseInvoiceSchema = Joi.object({
  namingSeries: Joi.string().optional(),
  supplier: Joi.string().required(),
  supplierName: Joi.string().optional(),
  companyId: Joi.string().required(),
  postingDate: Joi.string().isoDate().required(),
  dueDate: Joi.string().isoDate().optional(),
  billNo: Joi.string().optional(),
  billDate: Joi.string().isoDate().optional(),
  currency: Joi.string().optional().max(10),
  conversionRate: Joi.number().optional().min(0),
  creditTo: Joi.string().optional(),
  partyAccountCurrency: Joi.string().optional().max(10),
  discountAmount: Joi.number().optional().min(0),
  costCenterId: Joi.string().optional(),
  project: Joi.string().optional(),
  purchaseOrder: Joi.string().optional(),
  purchaseReceipt: Joi.string().optional(),
  isReturn: Joi.boolean().optional(),
  returnAgainst: Joi.string().optional(),
  isOpening: Joi.boolean().optional(),
  remarks: Joi.string().optional(),
  items: Joi.array().items(purchaseInvoiceItemSchema).min(1).required(),
});

export const updatePurchaseInvoiceSchema = Joi.object({
  namingSeries: Joi.string().optional(),
  supplier: Joi.string().optional(),
  supplierName: Joi.string().optional(),
  companyId: Joi.string().optional(),
  postingDate: Joi.string().isoDate().optional(),
  dueDate: Joi.string().isoDate().optional(),
  billNo: Joi.string().optional(),
  billDate: Joi.string().isoDate().optional(),
  currency: Joi.string().optional().max(10),
  conversionRate: Joi.number().optional().min(0),
  creditTo: Joi.string().optional(),
  partyAccountCurrency: Joi.string().optional().max(10),
  discountAmount: Joi.number().optional().min(0),
  costCenterId: Joi.string().optional(),
  project: Joi.string().optional(),
  purchaseOrder: Joi.string().optional(),
  purchaseReceipt: Joi.string().optional(),
  isReturn: Joi.boolean().optional(),
  returnAgainst: Joi.string().optional(),
  isOpening: Joi.boolean().optional(),
  remarks: Joi.string().optional(),
  items: Joi.array().items(purchaseInvoiceItemSchema).min(1).optional(),
});

export const getPurchaseInvoiceParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getPurchaseInvoicesQuerySchema = Joi.object({
  companyId: Joi.string().allow('').optional(),
  supplier: Joi.string().allow('').optional(),
  status: Joi.string().allow('').optional(),
  isReturn: Joi.string().allow('').optional(),
  fromDate: Joi.alternatives().try(Joi.string().isoDate(), Joi.string().allow('')).optional(),
  toDate: Joi.alternatives().try(Joi.string().isoDate(), Joi.string().allow('')).optional(),
  search: Joi.string().allow('').optional(),
  page: Joi.string().allow('').optional(),
  limit: Joi.string().allow('').optional(),
});

