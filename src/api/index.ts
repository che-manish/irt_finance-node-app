import { Router } from 'express';
import { config } from '../config/env';
import v1Router from './modules/v1';

const router = Router();

// Version 1 API
router.use(`/${config.api.version}`, v1Router);

// Future: Version 2 API
// router.use('/v2', v2Router);

export default router;

