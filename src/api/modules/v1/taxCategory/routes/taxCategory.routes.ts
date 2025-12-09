import { Router } from 'express';
import { taxCategoryController } from '../controllers/taxCategory.controller';
import { validate } from '../../../../../shared/middleware/validation';
import { authenticate } from '../../../../../shared/middleware/auth';
import {
  createTaxCategorySchema,
  updateTaxCategorySchema,
  getTaxCategoryParamsSchema,
  getTaxCategoriesQuerySchema,
} from '../validators/taxCategory.validator';

const router = Router();

// All tax category routes require authentication
router.use(authenticate);

// Get all tax categories
router.get(
  '/',
  validate({ query: getTaxCategoriesQuerySchema }),
  taxCategoryController.getAllTaxCategories.bind(taxCategoryController)
);

// Get tax category by ID
router.get(
  '/:id',
  validate({ params: getTaxCategoryParamsSchema }),
  taxCategoryController.getTaxCategoryById.bind(taxCategoryController)
);

// Create tax category
router.post(
  '/',
  validate({ body: createTaxCategorySchema }),
  taxCategoryController.createTaxCategory.bind(taxCategoryController)
);

// Update tax category
router.put(
  '/:id',
  validate({ params: getTaxCategoryParamsSchema, body: updateTaxCategorySchema }),
  taxCategoryController.updateTaxCategory.bind(taxCategoryController)
);

// Delete tax category
router.delete(
  '/:id',
  validate({ params: getTaxCategoryParamsSchema }),
  taxCategoryController.deleteTaxCategory.bind(taxCategoryController)
);

export default router;

