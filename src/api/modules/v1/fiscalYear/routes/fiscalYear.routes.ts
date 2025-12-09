import { Router } from 'express';
import { fiscalYearController } from '../controllers/fiscalYear.controller';
import { validate } from '../../../../../shared/middleware/validation';
import {
  createFiscalYearSchema,
  updateFiscalYearSchema,
  getFiscalYearParamsSchema,
  getFiscalYearsQuerySchema,
} from '../validators/fiscalYear.validator';
import { authenticate } from '../../../../../shared/middleware/auth';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  validate({ query: getFiscalYearsQuerySchema }),
  fiscalYearController.getAllFiscalYears.bind(fiscalYearController)
);

router.get(
  '/:id',
  validate({ params: getFiscalYearParamsSchema }),
  fiscalYearController.getFiscalYearById.bind(fiscalYearController)
);

router.post(
  '/',
  validate({ body: createFiscalYearSchema }),
  fiscalYearController.createFiscalYear.bind(fiscalYearController)
);

router.put(
  '/:id',
  validate({ params: getFiscalYearParamsSchema, body: updateFiscalYearSchema }),
  fiscalYearController.updateFiscalYear.bind(fiscalYearController)
);

router.delete(
  '/:id',
  validate({ params: getFiscalYearParamsSchema }),
  fiscalYearController.deleteFiscalYear.bind(fiscalYearController)
);

export default router;

