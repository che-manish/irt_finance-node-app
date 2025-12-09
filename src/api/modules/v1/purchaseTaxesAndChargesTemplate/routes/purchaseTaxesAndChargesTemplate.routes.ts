import { Router } from 'express';
import { purchaseTaxesAndChargesTemplateController } from '../controllers/purchaseTaxesAndChargesTemplate.controller';
import { validate } from '../../../../../shared/middleware/validation';
import { authenticate } from '../../../../../shared/middleware/auth';
import {
  createPurchaseTaxesAndChargesTemplateSchema,
  updatePurchaseTaxesAndChargesTemplateSchema,
  getPurchaseTaxesAndChargesTemplateParamsSchema,
  getPurchaseTaxesAndChargesTemplatesQuerySchema,
} from '../validators/purchaseTaxesAndChargesTemplate.validator';

const router = Router();

// All purchase taxes and charges template routes require authentication
router.use(authenticate);

// Get all purchase taxes and charges templates
router.get(
  '/',
  validate({ query: getPurchaseTaxesAndChargesTemplatesQuerySchema }),
  purchaseTaxesAndChargesTemplateController.getAllPurchaseTaxesAndChargesTemplates.bind(purchaseTaxesAndChargesTemplateController)
);

// Get purchase taxes and charges template by ID
router.get(
  '/:id',
  validate({ params: getPurchaseTaxesAndChargesTemplateParamsSchema }),
  purchaseTaxesAndChargesTemplateController.getPurchaseTaxesAndChargesTemplateById.bind(purchaseTaxesAndChargesTemplateController)
);

// Create purchase taxes and charges template
router.post(
  '/',
  validate({ body: createPurchaseTaxesAndChargesTemplateSchema }),
  purchaseTaxesAndChargesTemplateController.createPurchaseTaxesAndChargesTemplate.bind(purchaseTaxesAndChargesTemplateController)
);

// Update purchase taxes and charges template
router.put(
  '/:id',
  validate({ params: getPurchaseTaxesAndChargesTemplateParamsSchema, body: updatePurchaseTaxesAndChargesTemplateSchema }),
  purchaseTaxesAndChargesTemplateController.updatePurchaseTaxesAndChargesTemplate.bind(purchaseTaxesAndChargesTemplateController)
);

// Delete purchase taxes and charges template
router.delete(
  '/:id',
  validate({ params: getPurchaseTaxesAndChargesTemplateParamsSchema }),
  purchaseTaxesAndChargesTemplateController.deletePurchaseTaxesAndChargesTemplate.bind(purchaseTaxesAndChargesTemplateController)
);

export default router;

