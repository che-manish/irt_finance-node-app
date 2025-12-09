import { Router } from 'express';
import { costCenterAllocationController } from '../controllers/costCenterAllocation.controller';
import { validate } from '../../../../../shared/middleware/validation';
import { authenticate } from '../../../../../shared/middleware/auth';
import {
  createCostCenterAllocationSchema,
  updateCostCenterAllocationSchema,
  getCostCenterAllocationParamsSchema,
  getCostCenterAllocationsQuerySchema,
  submitCostCenterAllocationParamsSchema,
  cancelCostCenterAllocationParamsSchema,
} from '../validators/costCenterAllocation.validator';

const router = Router();

// All cost center allocation routes require authentication
router.use(authenticate);

// Get all cost center allocations
router.get(
  '/',
  validate({ query: getCostCenterAllocationsQuerySchema }),
  costCenterAllocationController.getAllCostCenterAllocations.bind(costCenterAllocationController)
);

// Get cost center allocation by ID
router.get(
  '/:id',
  validate({ params: getCostCenterAllocationParamsSchema }),
  costCenterAllocationController.getCostCenterAllocationById.bind(costCenterAllocationController)
);

// Create cost center allocation
router.post(
  '/',
  validate({ body: createCostCenterAllocationSchema }),
  costCenterAllocationController.createCostCenterAllocation.bind(costCenterAllocationController)
);

// Update cost center allocation
router.put(
  '/:id',
  validate({ params: getCostCenterAllocationParamsSchema, body: updateCostCenterAllocationSchema }),
  costCenterAllocationController.updateCostCenterAllocation.bind(costCenterAllocationController)
);

// Submit cost center allocation
router.post(
  '/:id/submit',
  validate({ params: submitCostCenterAllocationParamsSchema }),
  costCenterAllocationController.submitCostCenterAllocation.bind(costCenterAllocationController)
);

// Cancel cost center allocation
router.post(
  '/:id/cancel',
  validate({ params: cancelCostCenterAllocationParamsSchema }),
  costCenterAllocationController.cancelCostCenterAllocation.bind(costCenterAllocationController)
);

// Delete cost center allocation
router.delete(
  '/:id',
  validate({ params: getCostCenterAllocationParamsSchema }),
  costCenterAllocationController.deleteCostCenterAllocation.bind(costCenterAllocationController)
);

export default router;

