import { Router } from 'express';
import { companyController } from '../controllers/company.controller';
import { validate } from '../../../../../shared/middleware/validation';
import {
  createCompanySchema,
  updateCompanySchema,
  getCompanyParamsSchema,
  getCompaniesQuerySchema,
} from '../validators/company.validator';
import { authenticate } from '../../../../../shared/middleware/auth';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Get all companies
router.get(
  '/',
  validate({ query: getCompaniesQuerySchema }),
  companyController.getAllCompanies.bind(companyController)
);

// Get company by ID
router.get(
  '/:id',
  validate({ params: getCompanyParamsSchema }),
  companyController.getCompanyById.bind(companyController)
);

// Create company
router.post(
  '/',
  validate({ body: createCompanySchema }),
  companyController.createCompany.bind(companyController)
);

// Update company
router.put(
  '/:id',
  validate({ params: getCompanyParamsSchema, body: updateCompanySchema }),
  companyController.updateCompany.bind(companyController)
);

// Delete company
router.delete(
  '/:id',
  validate({ params: getCompanyParamsSchema }),
  companyController.deleteCompany.bind(companyController)
);

export default router;

