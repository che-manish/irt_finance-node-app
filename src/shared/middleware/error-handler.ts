import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { ResponseHandler } from '../utils/response';
import { HTTP_STATUS } from '../../config/constants';

export const errorHandler = (
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response | void => {
  // If response already sent, delegate to default Express error handler
  if (res.headersSent) {
    return _next(err);
  }

  if (err instanceof AppError) {
    return ResponseHandler.error(
      res,
      err.message,
      err.statusCode,
      err.name
    );
  }

  // Log error for debugging
  console.error('Error:', err);
  if (err.stack && process.env.NODE_ENV === 'development') {
    console.error('Stack:', err.stack);
  }

  // Default error response
  return ResponseHandler.error(
    res,
    'Internal server error',
    HTTP_STATUS.INTERNAL_SERVER_ERROR,
    process.env.NODE_ENV === 'development' ? err.message : undefined
  );
};

export const notFoundHandler = (
  req: Request,
  res: Response,
  _next: NextFunction
): Response => {
  if (process.env.NODE_ENV === 'development') {
    console.log(`❌ 404 - Route not found: ${req.method} ${req.originalUrl}`);
    console.log(`   Path: ${req.path}`);
    console.log(`   Base URL: ${req.baseUrl}`);
  }
  return ResponseHandler.notFound(res, `Route ${req.originalUrl} not found`);
};

