import { db } from '../../config/database';
import { glEntries, NewGLEntry } from '../../db/schema';
import { eq, and, gte, lte } from 'drizzle-orm';

export class GLEntryService {
  /**
   * Create GL Entry
   */
  async createGLEntry(data: NewGLEntry): Promise<typeof glEntries.$inferSelect> {
    const result = await db
      .insert(glEntries)
      .values({
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return result[0];
  }

  /**
   * Create multiple GL Entries in a transaction
   */
  async createGLEntries(entries: NewGLEntry[]): Promise<typeof glEntries.$inferSelect[]> {
    const result = await db
      .insert(glEntries)
      .values(
        entries.map((entry) => ({
          ...entry,
          createdAt: new Date(),
          updatedAt: new Date(),
        }))
      )
      .returning();

    return result;
  }

  /**
   * Get GL Entries for an account
   */
  async getAccountGLEntries(
    accountId: string,
    filters?: {
      fromDate?: Date;
      toDate?: Date;
      companyId?: string;
    }
  ) {
    const conditions = [eq(glEntries.accountId, accountId)];

    if (filters?.fromDate) {
      conditions.push(gte(glEntries.postingDate, filters.fromDate.toISOString().split('T')[0]));
    }

    if (filters?.toDate) {
      conditions.push(lte(glEntries.postingDate, filters.toDate.toISOString().split('T')[0]));
    }

    if (filters?.companyId) {
      conditions.push(eq(glEntries.companyId, filters.companyId));
    }

    return db
      .select()
      .from(glEntries)
      .where(and(...conditions))
      .orderBy(glEntries.postingDate, glEntries.createdAt);
  }

  /**
   * Cancel GL Entries (mark as cancelled)
   */
  async cancelGLEntries(voucherType: string, voucherNo: string): Promise<void> {
    await db
      .update(glEntries)
      .set({
        isCancelled: true,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(glEntries.voucherType, voucherType),
          eq(glEntries.voucherNo, voucherNo),
          eq(glEntries.isCancelled, false)
        )
      );
  }
}

export const glEntryService = new GLEntryService();

