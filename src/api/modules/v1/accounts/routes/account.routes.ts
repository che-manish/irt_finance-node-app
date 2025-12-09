import { Router } from 'express';
import { accountController } from '../controllers/account.controller';
import { validate } from '../../../../../shared/middleware/validation';
import { authenticate } from '../../../../../shared/middleware/auth';
import {
  createAccountSchema,
  updateAccountSchema,
  getAccountParamsSchema,
  getAccountsQuerySchema,
} from '../validators/account.validator';

const router = Router();

// All account routes require authentication
router.use(authenticate);

// Get all accounts
router.get(
  '/',
  validate({ query: getAccountsQuerySchema }),
  accountController.getAllAccounts.bind(accountController)
);

// Get account tree
router.get(
  '/tree',
  accountController.getAccountTree.bind(accountController)
);

// Get account by ID
router.get(
  '/:id',
  validate({ params: getAccountParamsSchema }),
  accountController.getAccountById.bind(accountController)
);

// Create account
router.post(
  '/',
  validate({ body: createAccountSchema }),
  accountController.createAccount.bind(accountController)
);

// Update account
router.put(
  '/:id',
  validate({ params: getAccountParamsSchema, body: updateAccountSchema }),
  accountController.updateAccount.bind(accountController)
);

// Delete account
router.delete(
  '/:id',
  validate({ params: getAccountParamsSchema }),
  accountController.deleteAccount.bind(accountController)
);

export default router;

