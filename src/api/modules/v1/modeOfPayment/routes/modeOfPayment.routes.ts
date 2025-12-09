import { Router } from 'express';
import { modeOfPaymentController } from '../controllers/modeOfPayment.controller';
import { validate } from '../../../../../shared/middleware/validation';
import { authenticate } from '../../../../../shared/middleware/auth';
import {
  createModeOfPaymentSchema,
  updateModeOfPaymentSchema,
  getModeOfPaymentParamsSchema,
  getModeOfPaymentsQuerySchema,
} from '../validators/modeOfPayment.validator';

const router = Router();

// All mode of payment routes require authentication
router.use(authenticate);

// Get all modes of payment
router.get(
  '/',
  validate({ query: getModeOfPaymentsQuerySchema }),
  modeOfPaymentController.getAllModeOfPayments.bind(modeOfPaymentController)
);

// Get mode of payment by ID
router.get(
  '/:id',
  validate({ params: getModeOfPaymentParamsSchema }),
  modeOfPaymentController.getModeOfPaymentById.bind(modeOfPaymentController)
);

// Create mode of payment
router.post(
  '/',
  validate({ body: createModeOfPaymentSchema }),
  modeOfPaymentController.createModeOfPayment.bind(modeOfPaymentController)
);

// Update mode of payment
router.put(
  '/:id',
  validate({ params: getModeOfPaymentParamsSchema, body: updateModeOfPaymentSchema }),
  modeOfPaymentController.updateModeOfPayment.bind(modeOfPaymentController)
);

// Delete mode of payment
router.delete(
  '/:id',
  validate({ params: getModeOfPaymentParamsSchema }),
  modeOfPaymentController.deleteModeOfPayment.bind(modeOfPaymentController)
);

export default router;

