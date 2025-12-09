import { Router } from 'express';
import { paymentTermController } from '../controllers/paymentTerm.controller';
import { validate } from '../../../../../shared/middleware/validation';
import { authenticate } from '../../../../../shared/middleware/auth';
import {
  createPaymentTermSchema,
  updatePaymentTermSchema,
  getPaymentTermParamsSchema,
  getPaymentTermsQuerySchema,
} from '../validators/paymentTerm.validator';

const router = Router();

// All payment term routes require authentication
router.use(authenticate);

// Get all payment terms
router.get(
  '/',
  validate({ query: getPaymentTermsQuerySchema }),
  paymentTermController.getAllPaymentTerms.bind(paymentTermController)
);

// Get payment term by ID
router.get(
  '/:id',
  validate({ params: getPaymentTermParamsSchema }),
  paymentTermController.getPaymentTermById.bind(paymentTermController)
);

// Create payment term
router.post(
  '/',
  validate({ body: createPaymentTermSchema }),
  paymentTermController.createPaymentTerm.bind(paymentTermController)
);

// Update payment term
router.put(
  '/:id',
  validate({ params: getPaymentTermParamsSchema, body: updatePaymentTermSchema }),
  paymentTermController.updatePaymentTerm.bind(paymentTermController)
);

// Delete payment term
router.delete(
  '/:id',
  validate({ params: getPaymentTermParamsSchema }),
  paymentTermController.deletePaymentTerm.bind(paymentTermController)
);

export default router;

