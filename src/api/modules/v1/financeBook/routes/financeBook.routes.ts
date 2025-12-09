import { Router } from 'express';
import { financeBookController } from '../controllers/financeBook.controller';
import { validate } from '../../../../../shared/middleware/validation';
import { authenticate } from '../../../../../shared/middleware/auth';
import {
  createFinanceBookSchema,
  updateFinanceBookSchema,
  getFinanceBookParamsSchema,
  getFinanceBooksQuerySchema,
} from '../validators/financeBook.validator';

const router = Router();

// All finance book routes require authentication
router.use(authenticate);

// Get all finance books
router.get(
  '/',
  validate({ query: getFinanceBooksQuerySchema }),
  financeBookController.getAllFinanceBooks.bind(financeBookController)
);

// Get finance book by ID
router.get(
  '/:id',
  validate({ params: getFinanceBookParamsSchema }),
  financeBookController.getFinanceBookById.bind(financeBookController)
);

// Create finance book
router.post(
  '/',
  validate({ body: createFinanceBookSchema }),
  financeBookController.createFinanceBook.bind(financeBookController)
);

// Update finance book
router.put(
  '/:id',
  validate({ params: getFinanceBookParamsSchema, body: updateFinanceBookSchema }),
  financeBookController.updateFinanceBook.bind(financeBookController)
);

// Delete finance book
router.delete(
  '/:id',
  validate({ params: getFinanceBookParamsSchema }),
  financeBookController.deleteFinanceBook.bind(financeBookController)
);

export default router;

