import { Router } from 'express';
import { bankAccountController } from '../controllers/bankAccount.controller';
import { validate } from '../../../../../shared/middleware/validation';
import {
  createBankAccountSchema,
  updateBankAccountSchema,
  getBankAccountParamsSchema,
  getBankAccountsQuerySchema,
} from '../validators/bankAccount.validator';
import { authenticate } from '../../../../../shared/middleware/auth';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  validate({ query: getBankAccountsQuerySchema }),
  bankAccountController.getAllBankAccounts.bind(bankAccountController)
);

router.get(
  '/party',
  bankAccountController.getPartyBankAccount.bind(bankAccountController)
);

router.get(
  '/default-company',
  bankAccountController.getDefaultCompanyBankAccount.bind(bankAccountController)
);

router.get(
  '/:id',
  validate({ params: getBankAccountParamsSchema }),
  bankAccountController.getBankAccountById.bind(bankAccountController)
);

router.post(
  '/',
  validate({ body: createBankAccountSchema }),
  bankAccountController.createBankAccount.bind(bankAccountController)
);

router.put(
  '/:id',
  validate({ params: getBankAccountParamsSchema, body: updateBankAccountSchema }),
  bankAccountController.updateBankAccount.bind(bankAccountController)
);

router.delete(
  '/:id',
  validate({ params: getBankAccountParamsSchema }),
  bankAccountController.deleteBankAccount.bind(bankAccountController)
);

export default router;

