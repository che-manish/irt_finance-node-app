import { Request, Response, NextFunction } from 'express';
import { db } from '../../config/database';
import { apiLogs } from '../../db/schema';
import { AuthenticatedRequest } from '../types/api.types';

/**
 * API Logging Middleware - MANDATORY for all API requests
 * Logs all API requests and responses to database for audit and monitoring
 * This middleware is applied globally and cannot be bypassed
 */
export const apiLogger = async (
  req: Request | AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const startTime = Date.now();
  const requestBody = req.body && Object.keys(req.body).length > 0 ? req.body : null;
  const queryParams = req.query && Object.keys(req.query).length > 0 ? req.query : null;
  // const pathParams = req.params && Object.keys(req.params).length > 0 ? req.params : null; // Currently unused

  // Store original res.json and res.send to capture response
  const originalJson = res.json.bind(res);
  const originalSend = res.send.bind(res);
  let responseBody: any = null;
  let statusCode = res.statusCode || 200;

  // Override res.json to capture response body
  res.json = function (body: any) {
    responseBody = body;
    statusCode = res.statusCode || 200;
    return originalJson(body);
  };

  // Override res.send to capture response body (for non-JSON responses)
  res.send = function (body: any) {
    if (!responseBody) {
      responseBody = body;
    }
    statusCode = res.statusCode || 200;
    return originalSend(body);
  };

  // Capture response when it finishes
  res.on('finish', async () => {
    try {
      const responseTime = Date.now() - startTime;
      const ipAddress = req.ip || 
        (req.socket && req.socket.remoteAddress) || 
        (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
        'unknown';
      const userAgent = req.get('user-agent') || 'unknown';
      const userId = (req as AuthenticatedRequest).user?.id || null;

      // Sanitize sensitive data from request/response bodies
      const sanitizedRequestBody = requestBody ? sanitizeSensitiveData(JSON.parse(JSON.stringify(requestBody))) : null;
      const sanitizedResponseBody = responseBody ? sanitizeSensitiveData(JSON.parse(JSON.stringify(responseBody))) : null;

      // Log to database
      await db.insert(apiLogs).values({
        userId,
        method: req.method,
        path: req.originalUrl || req.url,
        statusCode,
        responseTime,
        requestBody: sanitizedRequestBody,
        responseBody: sanitizedResponseBody,
        queryParams: queryParams ? JSON.parse(JSON.stringify(queryParams)) : null,
        ipAddress,
        userAgent,
        error: statusCode >= 400 ? (sanitizedResponseBody ? JSON.stringify(sanitizedResponseBody) : null) : null,
      });
    } catch (error) {
      // Don't fail the request if logging fails, but log the error
      console.error('Failed to log API request:', error);
    }
  });

  // Handle errors
  res.on('error', async (err) => {
    try {
      const responseTime = Date.now() - startTime;
      const ipAddress = req.ip || 
        (req.socket && req.socket.remoteAddress) || 
        (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
        'unknown';
      const userAgent = req.get('user-agent') || 'unknown';
      const userId = (req as AuthenticatedRequest).user?.id || null;

      await db.insert(apiLogs).values({
        userId,
        method: req.method,
        path: req.originalUrl || req.url,
        statusCode: 500,
        responseTime,
        requestBody: requestBody ? JSON.parse(JSON.stringify(requestBody)) : null,
        responseBody: null,
        queryParams: queryParams ? JSON.parse(JSON.stringify(queryParams)) : null,
        ipAddress,
        userAgent,
        error: err.message || 'Unknown error',
      });
    } catch (logError) {
      console.error('Failed to log API error:', logError);
    }
  });

  next();
};

/**
 * Sanitize sensitive data from request/response bodies
 * Removes passwords, tokens, and other sensitive information
 */
function sanitizeSensitiveData(data: any): any {
  if (!data || typeof data !== 'object') {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map(item => sanitizeSensitiveData(item));
  }

  const sensitiveFields = [
    'password',
    'token',
    'accessToken',
    'refreshToken',
    'apiKey',
    'secret',
    'authorization',
    'authToken',
    'jwt',
    'privateKey',
    'creditCard',
    'cvv',
    'ssn',
    'pin',
  ];

  const sanitized: any = {};
  for (const [key, value] of Object.entries(data)) {
    const lowerKey = key.toLowerCase();
    const isSensitive = sensitiveFields.some(field => lowerKey.includes(field.toLowerCase()));

    if (isSensitive) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeSensitiveData(value);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

