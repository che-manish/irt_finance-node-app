import { Router } from 'express';
import { salesInvoiceController } from '../controllers/salesInvoice.controller';
import { validate } from '../../../../../shared/middleware/validation';
import {
  createSalesInvoiceSchema,
  updateSalesInvoiceSchema,
  getSalesInvoiceParamsSchema,
  getSalesInvoicesQuerySchema,
} from '../validators/salesInvoice.validator';

const router = Router();

// Get all sales invoices
router.get(
  '/',
  validate({ query: getSalesInvoicesQuerySchema }),
  salesInvoiceController.getAllSalesInvoices.bind(salesInvoiceController)
);

// Get sales invoice by ID
router.get(
  '/:id',
  validate({ params: getSalesInvoiceParamsSchema }),
  salesInvoiceController.getSalesInvoiceById.bind(salesInvoiceController)
);

// Create sales invoice
router.post(
  '/',
  validate({ body: createSalesInvoiceSchema }),
  salesInvoiceController.createSalesInvoice.bind(salesInvoiceController)
);

// Update sales invoice
router.put(
  '/:id',
  validate({ params: getSalesInvoiceParamsSchema, body: updateSalesInvoiceSchema }),
  salesInvoiceController.updateSalesInvoice.bind(salesInvoiceController)
);

// Delete sales invoice (soft delete)
router.delete(
  '/:id',
  validate({ params: getSalesInvoiceParamsSchema }),
  salesInvoiceController.deleteSalesInvoice.bind(salesInvoiceController)
);

// Submit sales invoice
router.post(
  '/:id/submit',
  validate({ params: getSalesInvoiceParamsSchema }),
  salesInvoiceController.submitSalesInvoice.bind(salesInvoiceController)
);

// Cancel sales invoice
router.post(
  '/:id/cancel',
  validate({ params: getSalesInvoiceParamsSchema }),
  salesInvoiceController.cancelSalesInvoice.bind(salesInvoiceController)
);

export default router;

