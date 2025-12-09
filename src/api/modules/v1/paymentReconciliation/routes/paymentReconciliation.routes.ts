import { Router } from 'express';
import { paymentReconciliationController } from '../controllers/paymentReconciliation.controller';
import { validate } from '../../../../../shared/middleware/validation';
import { authenticate } from '../../../../../shared/middleware/auth';
import {
  createPaymentReconciliationSchema,
  updatePaymentReconciliationSchema,
  getPaymentReconciliationParamsSchema,
  getPaymentReconciliationsQuerySchema,
} from '../validators/paymentReconciliation.validator';

const router = Router();

// All payment reconciliation routes require authentication
router.use(authenticate);

// Get all payment reconciliations
router.get(
  '/',
  validate({ query: getPaymentReconciliationsQuerySchema }),
  paymentReconciliationController.getAllPaymentReconciliations.bind(paymentReconciliationController)
);

// Get payment reconciliation by ID
router.get(
  '/:id',
  validate({ params: getPaymentReconciliationParamsSchema }),
  paymentReconciliationController.getPaymentReconciliationById.bind(paymentReconciliationController)
);

// Create payment reconciliation
router.post(
  '/',
  validate({ body: createPaymentReconciliationSchema }),
  paymentReconciliationController.createPaymentReconciliation.bind(paymentReconciliationController)
);

// Update payment reconciliation
router.put(
  '/:id',
  validate({ params: getPaymentReconciliationParamsSchema, body: updatePaymentReconciliationSchema }),
  paymentReconciliationController.updatePaymentReconciliation.bind(paymentReconciliationController)
);

// Delete payment reconciliation
router.delete(
  '/:id',
  validate({ params: getPaymentReconciliationParamsSchema }),
  paymentReconciliationController.deletePaymentReconciliation.bind(paymentReconciliationController)
);

// Reconcile payment reconciliation
router.post(
  '/:id/reconcile',
  validate({ params: getPaymentReconciliationParamsSchema }),
  paymentReconciliationController.reconcilePaymentReconciliation.bind(paymentReconciliationController)
);

export default router;

