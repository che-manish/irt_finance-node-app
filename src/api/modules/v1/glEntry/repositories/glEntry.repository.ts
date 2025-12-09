import { db } from '../../../../../config/database';
import { glEntries, GLEntry, NewGLEntry } from '../../../../../db/schema';
import { eq, and, gte, lte } from 'drizzle-orm';

export class GLEntryRepository {
  /**
   * Find all GL entries with filters
   */
  async findAll(filters?: {
    companyId?: string;
    accountId?: string;
    voucherType?: string;
    voucherNo?: string;
    fromDate?: string;
    toDate?: string;
    isCancelled?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ data: GLEntry[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [];

    if (filters?.companyId) {
      conditions.push(eq(glEntries.companyId, filters.companyId));
    }

    if (filters?.accountId) {
      conditions.push(eq(glEntries.accountId, filters.accountId));
    }

    if (filters?.voucherType) {
      conditions.push(eq(glEntries.voucherType, filters.voucherType));
    }

    if (filters?.voucherNo) {
      conditions.push(eq(glEntries.voucherNo, filters.voucherNo));
    }

    if (filters?.fromDate) {
      conditions.push(gte(glEntries.postingDate, filters.fromDate));
    }

    if (filters?.toDate) {
      conditions.push(lte(glEntries.postingDate, filters.toDate));
    }

    if (filters?.isCancelled !== undefined) {
      conditions.push(eq(glEntries.isCancelled, filters.isCancelled));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(glEntries)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(glEntries.postingDate, glEntries.createdAt),
      db
        .select({ count: glEntries.id })
        .from(glEntries)
        .where(whereClause),
    ]);

    const total = totalResult.length;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as GLEntry[],
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find GL entry by ID
   */
  async findById(id: string): Promise<GLEntry | null> {
    const [glEntry] = await db
      .select()
      .from(glEntries)
      .where(eq(glEntries.id, id))
      .limit(1);

    return glEntry || null;
  }

  /**
   * Find GL entries by voucher
   */
  async findByVoucher(voucherType: string, voucherNo: string): Promise<GLEntry[]> {
    return db
      .select()
      .from(glEntries)
      .where(
        and(
          eq(glEntries.voucherType, voucherType),
          eq(glEntries.voucherNo, voucherNo)
        )
      )
      .orderBy(glEntries.postingDate, glEntries.createdAt);
  }

  /**
   * Create GL entry
   */
  async create(data: NewGLEntry): Promise<GLEntry> {
    const [glEntry] = await db
      .insert(glEntries)
      .values({
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return glEntry;
  }

  /**
   * Create multiple GL entries
   */
  async createMultiple(entries: NewGLEntry[]): Promise<GLEntry[]> {
    const result = await db
      .insert(glEntries)
      .values(
        entries.map(entry => ({
          ...entry,
          createdAt: new Date(),
          updatedAt: new Date(),
        }))
      )
      .returning();

    return result;
  }

  /**
   * Update GL entry
   */
  async update(id: string, data: Partial<NewGLEntry>): Promise<GLEntry> {
    const [glEntry] = await db
      .update(glEntries)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(glEntries.id, id))
      .returning();

    return glEntry;
  }

  /**
   * Cancel GL entries (mark as cancelled)
   */
  async cancel(voucherType: string, voucherNo: string): Promise<void> {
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

  /**
   * Delete GL entry (hard delete - use with caution)
   */
  async delete(id: string): Promise<void> {
    await db.delete(glEntries).where(eq(glEntries.id, id));
  }
}

export const glEntryRepository = new GLEntryRepository();

