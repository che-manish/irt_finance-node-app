import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { validate } from '../../../../../shared/middleware/validation';
import { authenticate } from '../../../../../shared/middleware/auth';
import Joi from 'joi';

const router = Router();

// Login schema
const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

// Register schema
const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  firstName: Joi.string().optional(),
  lastName: Joi.string().optional(),
  role: Joi.string().valid('admin', 'accountant', 'viewer', 'user').optional(),
  companyId: Joi.string().optional(),
});

// Verify token schema
const verifyTokenSchema = Joi.object({
  token: Joi.string().required(),
});

// Public routes
router.post(
  '/login',
  validate({ body: loginSchema }),
  authController.login.bind(authController)
);

router.post(
  '/register',
  validate({ body: registerSchema }),
  authController.register.bind(authController)
);

router.post(
  '/verify-token',
  validate({ body: verifyTokenSchema }),
  authController.verifyToken.bind(authController)
);

// Protected routes
router.get(
  '/me',
  authenticate,
  authController.getCurrentUser.bind(authController)
);

export default router;

