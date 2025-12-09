import { Router } from 'express';
import { accountClosingBalanceController } from '../controllers/accountClosingBalance.controller';
import { validate } from '../../../../../shared/middleware/validation';
import { authenticate } from '../../../../../shared/middleware/auth';
import {
  createAccountClosingBalanceSchema,
  updateAccountClosingBalanceSchema,
  getAccountClosingBalanceParamsSchema,
  getAccountClosingBalancesQuerySchema,
} from '../validators/accountClosingBalance.validator';

const router = Router();

// All account closing balance routes require authentication
router.use(authenticate);

// Get all account closing balances
router.get(
  '/',
  validate({ query: getAccountClosingBalancesQuerySchema }),
  accountClosingBalanceController.getAllAccountClosingBalances.bind(accountClosingBalanceController)
);

// Get account closing balance by ID
router.get(
  '/:id',
  validate({ params: getAccountClosingBalanceParamsSchema }),
  accountClosingBalanceController.getAccountClosingBalanceById.bind(accountClosingBalanceController)
);

// Create account closing balance
router.post(
  '/',
  validate({ body: createAccountClosingBalanceSchema }),
  accountClosingBalanceController.createAccountClosingBalance.bind(accountClosingBalanceController)
);

// Update account closing balance
router.put(
  '/:id',
  validate({ params: getAccountClosingBalanceParamsSchema, body: updateAccountClosingBalanceSchema }),
  accountClosingBalanceController.updateAccountClosingBalance.bind(accountClosingBalanceController)
);

// Delete account closing balance
router.delete(
  '/:id',
  validate({ params: getAccountClosingBalanceParamsSchema }),
  accountClosingBalanceController.deleteAccountClosingBalance.bind(accountClosingBalanceController)
);

export default router;

