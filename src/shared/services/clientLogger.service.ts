// import { Request } from 'express'; // Unused for now
import { activityLogger } from './activityLogger.service';
import { AuthenticatedRequest } from '../types/api.types';

/**
 * Client-side logging service
 * Logs client-side errors and events
 */
export class ClientLoggerService {
  /**
   * Log client error
   */
  async logClientError(
    req: AuthenticatedRequest,
    error: {
      message: string;
      stack?: string;
      url?: string;
      line?: number;
      column?: number;
      timestamp?: string;
    }
  ): Promise<void> {
    try {
      const ipAddress = req.ip || req.socket.remoteAddress || 'unknown';
      const userAgent = req.get('user-agent') || 'unknown';

      await activityLogger.logActivity({
        userId: req.user?.id,
        action: 'CLIENT_ERROR',
        entityType: 'Client',
        description: `Client error: ${error.message}`,
        metadata: {
          error: error.message,
          stack: error.stack,
          url: error.url,
          line: error.line,
          column: error.column,
          timestamp: error.timestamp || new Date().toISOString(),
        },
        ipAddress,
        userAgent,
      });
    } catch (err) {
      console.error('Failed to log client error:', err);
    }
  }

  /**
   * Log client event
   */
  async logClientEvent(
    req: AuthenticatedRequest,
    event: {
      type: string;
      name: string;
      data?: Record<string, any>;
    }
  ): Promise<void> {
    try {
      const ipAddress = req.ip || req.socket.remoteAddress || 'unknown';
      const userAgent = req.get('user-agent') || 'unknown';

      await activityLogger.logActivity({
        userId: req.user?.id,
        action: 'CLIENT_EVENT',
        entityType: 'Client',
        description: `Client event: ${event.name}`,
        metadata: {
          eventType: event.type,
          eventName: event.name,
          ...event.data,
        },
        ipAddress,
        userAgent,
      });
    } catch (err) {
      console.error('Failed to log client event:', err);
    }
  }
}

export const clientLogger = new ClientLoggerService();

