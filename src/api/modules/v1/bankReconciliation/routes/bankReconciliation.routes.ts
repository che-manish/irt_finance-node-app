import { Router } from 'express';
import { bankReconciliationController } from '../controllers/bankReconciliation.controller';
import { validate } from '../../../../../shared/middleware/validation';
import {
  createBankReconciliationSchema,
  updateBankReconciliationSchema,
  getBankReconciliationParamsSchema,
  getBankReconciliationsQuerySchema,
} from '../validators/bankReconciliation.validator';
import { authenticate } from '../../../../../shared/middleware/auth';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  validate({ query: getBankReconciliationsQuerySchema }),
  bankReconciliationController.getAllBankReconciliations.bind(bankReconciliationController)
);

router.get(
  '/:id',
  validate({ params: getBankReconciliationParamsSchema }),
  bankReconciliationController.getBankReconciliationById.bind(bankReconciliationController)
);

router.post(
  '/',
  validate({ body: createBankReconciliationSchema }),
  bankReconciliationController.createBankReconciliation.bind(bankReconciliationController)
);

router.put(
  '/:id',
  validate({ params: getBankReconciliationParamsSchema, body: updateBankReconciliationSchema }),
  bankReconciliationController.updateBankReconciliation.bind(bankReconciliationController)
);

router.delete(
  '/:id',
  validate({ params: getBankReconciliationParamsSchema }),
  bankReconciliationController.deleteBankReconciliation.bind(bankReconciliationController)
);

router.post(
  '/:id/reconcile',
  validate({ params: getBankReconciliationParamsSchema }),
  bankReconciliationController.reconcileBankReconciliation.bind(bankReconciliationController)
);

export default router;


