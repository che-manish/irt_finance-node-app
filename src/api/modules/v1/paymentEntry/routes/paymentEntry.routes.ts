import { Router } from 'express';
import { paymentEntryController } from '../controllers/paymentEntry.controller';
import { validate } from '../../../../../shared/middleware/validation';
import {
  createPaymentEntrySchema,
  updatePaymentEntrySchema,
  getPaymentEntryParamsSchema,
  getPaymentEntriesQuerySchema,
} from '../validators/paymentEntry.validator';

const router = Router();

// Get all payment entries
router.get(
  '/',
  validate({ query: getPaymentEntriesQuerySchema }),
  paymentEntryController.getAllPaymentEntries.bind(paymentEntryController)
);

// Get payment entry by ID
router.get(
  '/:id',
  validate({ params: getPaymentEntryParamsSchema }),
  paymentEntryController.getPaymentEntryById.bind(paymentEntryController)
);

// Create payment entry
router.post(
  '/',
  validate({ body: createPaymentEntrySchema }),
  paymentEntryController.createPaymentEntry.bind(paymentEntryController)
);

// Update payment entry
router.put(
  '/:id',
  validate({ params: getPaymentEntryParamsSchema, body: updatePaymentEntrySchema }),
  paymentEntryController.updatePaymentEntry.bind(paymentEntryController)
);

// Delete payment entry (soft delete)
router.delete(
  '/:id',
  validate({ params: getPaymentEntryParamsSchema }),
  paymentEntryController.deletePaymentEntry.bind(paymentEntryController)
);

// Submit payment entry
router.post(
  '/:id/submit',
  validate({ params: getPaymentEntryParamsSchema }),
  paymentEntryController.submitPaymentEntry.bind(paymentEntryController)
);

// Cancel payment entry
router.post(
  '/:id/cancel',
  validate({ params: getPaymentEntryParamsSchema }),
  paymentEntryController.cancelPaymentEntry.bind(paymentEntryController)
);

export default router;

