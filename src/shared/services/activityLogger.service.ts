import { db } from '../../config/database';
import { activityLogs, users } from '../../db/schema';
import { eq } from 'drizzle-orm';

export class ActivityLoggerService {
  /**
   * Get user name/email for logging
   */
  private async getUserName(userId?: string): Promise<string | null> {
    if (!userId) return null;
    
    try {
      const user = await db
        .select({ email: users.email, firstName: users.firstName, lastName: users.lastName })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
      
      if (user[0]) {
        const name = user[0].firstName || user[0].lastName 
          ? `${user[0].firstName || ''} ${user[0].lastName || ''}`.trim()
          : null;
        return name || user[0].email || null;
      }
    } catch (error) {
      // Ignore errors
    }
    return null;
  }

  /**
   * Compare two objects and return changed fields
   */
  private getChangedFields(previous: Record<string, any>, current: Record<string, any>): string[] {
    const changed: string[] = [];
    const allKeys = new Set([...Object.keys(previous || {}), ...Object.keys(current || {})]);
    
    for (const key of allKeys) {
      const prevValue = previous?.[key];
      const currentValue = current?.[key];
      
      // Deep comparison for objects/arrays
      if (JSON.stringify(prevValue) !== JSON.stringify(currentValue)) {
        changed.push(key);
      }
    }
    
    return changed;
  }

  /**
   * Log user activity with previous and current data
   */
  async logActivity(data: {
    userId?: string;
    userName?: string; // Optional: provide user name directly
    action: string;
    entityType?: string;
    entityId?: string;
    description?: string;
    previousData?: Record<string, any>; // Data before change
    currentData?: Record<string, any>; // Data after change
    metadata?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<void> {
    try {
      // Get user name if not provided
      let userName = data.userName;
      if (!userName && data.userId) {
        const fetchedUserName = await this.getUserName(data.userId);
        userName = fetchedUserName || undefined;
      }

      // Calculate changed fields if both previous and current data are provided
      let changedFields: string[] | null = null;
      if (data.previousData && data.currentData) {
        changedFields = this.getChangedFields(data.previousData, data.currentData);
      }

      await db.insert(activityLogs).values({
        userId: data.userId || null,
        userName: userName || null,
        action: data.action,
        entityType: data.entityType || null,
        entityId: data.entityId || null,
        description: data.description || null,
        previousData: data.previousData || null,
        currentData: data.currentData || null,
        changedFields: changedFields || null,
        metadata: data.metadata || null,
        ipAddress: data.ipAddress || null,
        userAgent: data.userAgent || null,
      });
    } catch (error) {
      // Don't throw - logging should not break the application
      console.error('Failed to log activity:', error);
    }
  }

  /**
   * Log login activity
   */
  async logLogin(userId: string, ipAddress?: string, userAgent?: string): Promise<void> {
    await this.logActivity({
      userId,
      action: 'LOGIN',
      entityType: 'User',
      entityId: userId,
      description: 'User logged in',
      ipAddress,
      userAgent,
    });
  }

  /**
   * Log logout activity
   */
  async logLogout(userId: string, ipAddress?: string, userAgent?: string): Promise<void> {
    await this.logActivity({
      userId,
      action: 'LOGOUT',
      entityType: 'User',
      entityId: userId,
      description: 'User logged out',
      ipAddress,
      userAgent,
    });
  }

  /**
   * Log create activity
   */
  async logCreate(
    userId: string,
    entityType: string,
    entityId: string,
    description?: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.logActivity({
      userId,
      action: 'CREATE',
      entityType,
      entityId,
      description: description || `Created ${entityType}`,
      metadata,
    });
  }

  /**
   * Log update activity with previous and current data
   */
  async logUpdate(
    userId: string,
    entityType: string,
    entityId: string,
    previousData: Record<string, any>,
    currentData: Record<string, any>,
    description?: string,
    metadata?: Record<string, any>,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    const changedFields = this.getChangedFields(previousData, currentData);
    const descriptionText = description || 
      `Updated ${entityType}: Changed ${changedFields.length} field(s) - ${changedFields.join(', ')}`;

    await this.logActivity({
      userId,
      action: 'UPDATE',
      entityType,
      entityId,
      description: descriptionText,
      previousData,
      currentData,
      metadata,
      ipAddress,
      userAgent,
    });
  }

  /**
   * Log delete activity
   */
  async logDelete(
    userId: string,
    entityType: string,
    entityId: string,
    description?: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.logActivity({
      userId,
      action: 'DELETE',
      entityType,
      entityId,
      description: description || `Deleted ${entityType}`,
      metadata,
    });
  }
}

export const activityLogger = new ActivityLoggerService();

