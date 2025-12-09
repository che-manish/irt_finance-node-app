import { Router } from 'express';
import { salesTaxesAndChargesTemplateController } from '../controllers/salesTaxesAndChargesTemplate.controller';
import { validate } from '../../../../../shared/middleware/validation';
import { authenticate } from '../../../../../shared/middleware/auth';
import {
  createSalesTaxesAndChargesTemplateSchema,
  updateSalesTaxesAndChargesTemplateSchema,
  getSalesTaxesAndChargesTemplateParamsSchema,
  getSalesTaxesAndChargesTemplatesQuerySchema,
} from '../validators/salesTaxesAndChargesTemplate.validator';

const router = Router();

// All sales taxes and charges template routes require authentication
router.use(authenticate);

// Get all sales taxes and charges templates
router.get(
  '/',
  validate({ query: getSalesTaxesAndChargesTemplatesQuerySchema }),
  salesTaxesAndChargesTemplateController.getAllSalesTaxesAndChargesTemplates.bind(salesTaxesAndChargesTemplateController)
);

// Get sales taxes and charges template by ID
router.get(
  '/:id',
  validate({ params: getSalesTaxesAndChargesTemplateParamsSchema }),
  salesTaxesAndChargesTemplateController.getSalesTaxesAndChargesTemplateById.bind(salesTaxesAndChargesTemplateController)
);

// Create sales taxes and charges template
router.post(
  '/',
  validate({ body: createSalesTaxesAndChargesTemplateSchema }),
  salesTaxesAndChargesTemplateController.createSalesTaxesAndChargesTemplate.bind(salesTaxesAndChargesTemplateController)
);

// Update sales taxes and charges template
router.put(
  '/:id',
  validate({ params: getSalesTaxesAndChargesTemplateParamsSchema, body: updateSalesTaxesAndChargesTemplateSchema }),
  salesTaxesAndChargesTemplateController.updateSalesTaxesAndChargesTemplate.bind(salesTaxesAndChargesTemplateController)
);

// Delete sales taxes and charges template
router.delete(
  '/:id',
  validate({ params: getSalesTaxesAndChargesTemplateParamsSchema }),
  salesTaxesAndChargesTemplateController.deleteSalesTaxesAndChargesTemplate.bind(salesTaxesAndChargesTemplateController)
);

export default router;

