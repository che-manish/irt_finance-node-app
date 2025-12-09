import { Router } from 'express';
import { taxRuleController } from '../controllers/taxRule.controller';
import { validate } from '../../../../../shared/middleware/validation';
import { authenticate } from '../../../../../shared/middleware/auth';
import {
  createTaxRuleSchema,
  updateTaxRuleSchema,
  getTaxRuleParamsSchema,
  getTaxRulesQuerySchema,
} from '../validators/taxRule.validator';

const router = Router();

// All tax rule routes require authentication
router.use(authenticate);

// Get all tax rules
router.get(
  '/',
  validate({ query: getTaxRulesQuerySchema }),
  taxRuleController.getAllTaxRules.bind(taxRuleController)
);

// Get tax rule by ID
router.get(
  '/:id',
  validate({ params: getTaxRuleParamsSchema }),
  taxRuleController.getTaxRuleById.bind(taxRuleController)
);

// Create tax rule
router.post(
  '/',
  validate({ body: createTaxRuleSchema }),
  taxRuleController.createTaxRule.bind(taxRuleController)
);

// Update tax rule
router.put(
  '/:id',
  validate({ params: getTaxRuleParamsSchema, body: updateTaxRuleSchema }),
  taxRuleController.updateTaxRule.bind(taxRuleController)
);

// Delete tax rule
router.delete(
  '/:id',
  validate({ params: getTaxRuleParamsSchema }),
  taxRuleController.deleteTaxRule.bind(taxRuleController)
);

export default router;

