import { Router } from 'express';
import { costCenterController } from '../controllers/costCenter.controller';
import { validate } from '../../../../../shared/middleware/validation';
import {
  createCostCenterSchema,
  updateCostCenterSchema,
  getCostCenterParamsSchema,
  getCostCentersQuerySchema,
} from '../validators/costCenter.validator';
import { authenticate } from '../../../../../shared/middleware/auth';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  validate({ query: getCostCentersQuerySchema }),
  costCenterController.getAllCostCenters.bind(costCenterController)
);

router.get(
  '/:id',
  validate({ params: getCostCenterParamsSchema }),
  costCenterController.getCostCenterById.bind(costCenterController)
);

router.post(
  '/',
  validate({ body: createCostCenterSchema }),
  costCenterController.createCostCenter.bind(costCenterController)
);

router.put(
  '/:id',
  validate({ params: getCostCenterParamsSchema, body: updateCostCenterSchema }),
  costCenterController.updateCostCenter.bind(costCenterController)
);

router.delete(
  '/:id',
  validate({ params: getCostCenterParamsSchema }),
  costCenterController.deleteCostCenter.bind(costCenterController)
);

export default router;

