import { Router } from 'express';
import { assetController } from '../controllers/asset.controller';
import { validate } from '../../../../../shared/middleware/validation';
import {
  createAssetSchema,
  updateAssetSchema,
  getAssetParamsSchema,
  getAssetsQuerySchema,
} from '../validators/asset.validator';

const router = Router();

// Get all assets
router.get(
  '/',
  validate({ query: getAssetsQuerySchema }),
  assetController.getAllAssets.bind(assetController)
);

// Get asset by ID
router.get(
  '/:id',
  validate({ params: getAssetParamsSchema }),
  assetController.getAssetById.bind(assetController)
);

// Create asset
router.post(
  '/',
  validate({ body: createAssetSchema }),
  assetController.createAsset.bind(assetController)
);

// Update asset
router.put(
  '/:id',
  validate({ params: getAssetParamsSchema, body: updateAssetSchema }),
  assetController.updateAsset.bind(assetController)
);

// Delete asset (soft delete)
router.delete(
  '/:id',
  validate({ params: getAssetParamsSchema }),
  assetController.deleteAsset.bind(assetController)
);

// Submit asset
router.post(
  '/:id/submit',
  validate({ params: getAssetParamsSchema }),
  assetController.submitAsset.bind(assetController)
);

// Cancel asset
router.post(
  '/:id/cancel',
  validate({ params: getAssetParamsSchema }),
  assetController.cancelAsset.bind(assetController)
);

export default router;

