import { Router } from 'express';
import { budgetController } from '../controllers/budget.controller';
import { validate } from '../../../../../shared/middleware/validation';
import { authenticate } from '../../../../../shared/middleware/auth';
import {
  createBudgetSchema,
  updateBudgetSchema,
  getBudgetParamsSchema,
  getBudgetsQuerySchema,
} from '../validators/budget.validator';

const router = Router();

// All budget routes require authentication
router.use(authenticate);

// Get all budgets
router.get(
  '/',
  validate({ query: getBudgetsQuerySchema }),
  budgetController.getAllBudgets.bind(budgetController)
);

// Get budget by ID
router.get(
  '/:id',
  validate({ params: getBudgetParamsSchema }),
  budgetController.getBudgetById.bind(budgetController)
);

// Create budget
router.post(
  '/',
  validate({ body: createBudgetSchema }),
  budgetController.createBudget.bind(budgetController)
);

// Update budget
router.put(
  '/:id',
  validate({ params: getBudgetParamsSchema, body: updateBudgetSchema }),
  budgetController.updateBudget.bind(budgetController)
);

// Delete budget
router.delete(
  '/:id',
  validate({ params: getBudgetParamsSchema }),
  budgetController.deleteBudget.bind(budgetController)
);

// Submit budget
router.post(
  '/:id/submit',
  validate({ params: getBudgetParamsSchema }),
  budgetController.submitBudget.bind(budgetController)
);

// Cancel budget
router.post(
  '/:id/cancel',
  validate({ params: getBudgetParamsSchema }),
  budgetController.cancelBudget.bind(budgetController)
);

export default router;

