import { Router } from 'express';
import { purchaseInvoiceController } from '../controllers/purchaseInvoice.controller';
import { validate } from '../../../../../shared/middleware/validation';
import {
  createPurchaseInvoiceSchema,
  updatePurchaseInvoiceSchema,
  getPurchaseInvoiceParamsSchema,
  getPurchaseInvoicesQuerySchema,
} from '../validators/purchaseInvoice.validator';

const router = Router();

// Get all purchase invoices
router.get(
  '/',
  validate({ query: getPurchaseInvoicesQuerySchema }),
  purchaseInvoiceController.getAllPurchaseInvoices.bind(purchaseInvoiceController)
);

// Get purchase invoice by ID
router.get(
  '/:id',
  validate({ params: getPurchaseInvoiceParamsSchema }),
  purchaseInvoiceController.getPurchaseInvoiceById.bind(purchaseInvoiceController)
);

// Create purchase invoice
router.post(
  '/',
  validate({ body: createPurchaseInvoiceSchema }),
  purchaseInvoiceController.createPurchaseInvoice.bind(purchaseInvoiceController)
);

// Update purchase invoice
router.put(
  '/:id',
  validate({ params: getPurchaseInvoiceParamsSchema, body: updatePurchaseInvoiceSchema }),
  purchaseInvoiceController.updatePurchaseInvoice.bind(purchaseInvoiceController)
);

// Delete purchase invoice (soft delete)
router.delete(
  '/:id',
  validate({ params: getPurchaseInvoiceParamsSchema }),
  purchaseInvoiceController.deletePurchaseInvoice.bind(purchaseInvoiceController)
);

// Submit purchase invoice
router.post(
  '/:id/submit',
  validate({ params: getPurchaseInvoiceParamsSchema }),
  purchaseInvoiceController.submitPurchaseInvoice.bind(purchaseInvoiceController)
);

// Cancel purchase invoice
router.post(
  '/:id/cancel',
  validate({ params: getPurchaseInvoiceParamsSchema }),
  purchaseInvoiceController.cancelPurchaseInvoice.bind(purchaseInvoiceController)
);

export default router;

