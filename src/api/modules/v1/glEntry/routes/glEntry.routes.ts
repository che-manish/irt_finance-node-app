import { Router } from 'express';
import { glEntryController } from '../controllers/glEntry.controller';
import { validate } from '../../../../../shared/middleware/validation';
import {
  createGLEntrySchema,
  updateGLEntrySchema,
  getGLEntryParamsSchema,
  getGLEntriesQuerySchema,
} from '../validators/glEntry.validator';
import { authenticate } from '../../../../../shared/middleware/auth';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  validate({ query: getGLEntriesQuerySchema }),
  glEntryController.getAllGLEntries.bind(glEntryController)
);

router.get(
  '/:id',
  validate({ params: getGLEntryParamsSchema }),
  glEntryController.getGLEntryById.bind(glEntryController)
);

router.post(
  '/',
  validate({ body: createGLEntrySchema }),
  glEntryController.createGLEntry.bind(glEntryController)
);

router.put(
  '/:id',
  validate({ params: getGLEntryParamsSchema, body: updateGLEntrySchema }),
  glEntryController.updateGLEntry.bind(glEntryController)
);

router.delete(
  '/:id',
  validate({ params: getGLEntryParamsSchema }),
  glEntryController.deleteGLEntry.bind(glEntryController)
);

router.post(
  '/cancel',
  glEntryController.cancelGLEntries.bind(glEntryController)
);

export default router;

