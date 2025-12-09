import { db } from '../../../../../config/database';
import { modesOfPayment, modeOfPaymentAccounts, ModeOfPayment, NewModeOfPayment, NewModeOfPaymentAccount } from '../../../../../db/schema';
import { eq, and, ilike } from 'drizzle-orm';

export class ModeOfPaymentRepository {
  /**
   * Find all modes of payment with filters
   */
  async findAll(filters?: {
    search?: string;
    type?: 'Cash' | 'Bank' | 'General' | 'Phone';
    enabled?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ data: ModeOfPayment[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [eq(modesOfPayment.isActive, true)];

    if (filters?.type) {
      conditions.push(eq(modesOfPayment.type, filters.type));
    }

    if (filters?.enabled !== undefined) {
      conditions.push(eq(modesOfPayment.enabled, filters.enabled));
    }

    if (filters?.search) {
      conditions.push(ilike(modesOfPayment.modeOfPayment, `%${filters.search}%`));
    }

    const whereClause = and(...conditions);

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(modesOfPayment)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(modesOfPayment.modeOfPayment),
      db
        .select({ count: modesOfPayment.id })
        .from(modesOfPayment)
        .where(whereClause),
    ]);

    const total = totalResult.length;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as ModeOfPayment[],
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find mode of payment by ID
   */
  async findById(id: string): Promise<ModeOfPayment | null> {
    const [modeOfPayment] = await db
      .select()
      .from(modesOfPayment)
      .where(and(eq(modesOfPayment.id, id), eq(modesOfPayment.isActive, true)))
      .limit(1);
    return modeOfPayment || null;
  }

  /**
   * Find mode of payment by name
   */
  async findByName(modeOfPaymentName: string, excludeId?: string): Promise<ModeOfPayment | null> {
    const conditions = [eq(modesOfPayment.modeOfPayment, modeOfPaymentName), eq(modesOfPayment.isActive, true)];
    if (excludeId) {
      conditions.push(eq(modesOfPayment.id, excludeId));
    }
    const [modeOfPayment] = await db
      .select()
      .from(modesOfPayment)
      .where(and(...conditions))
      .limit(1);
    return modeOfPayment || null;
  }

  /**
   * Find accounts by mode of payment ID
   */
  async findAccountsByModeOfPaymentId(modeOfPaymentId: string) {
    return db
      .select()
      .from(modeOfPaymentAccounts)
      .where(eq(modeOfPaymentAccounts.modeOfPaymentId, modeOfPaymentId));
  }

  /**
   * Create mode of payment with accounts
   */
  async create(modeOfPaymentData: NewModeOfPayment, accounts?: NewModeOfPaymentAccount[]): Promise<ModeOfPayment> {
    return await db.transaction(async (tx) => {
      const [modeOfPayment] = await tx.insert(modesOfPayment).values(modeOfPaymentData).returning();

      if (accounts && accounts.length > 0) {
        const accountsToInsert = accounts.map((acc) => ({
          ...acc,
          modeOfPaymentId: modeOfPayment.id,
        })) as NewModeOfPaymentAccount[];
        await tx.insert(modeOfPaymentAccounts).values(accountsToInsert);
      }

      return modeOfPayment;
    });
  }

  /**
   * Update mode of payment with accounts
   */
  async update(id: string, modeOfPaymentData: Partial<NewModeOfPayment>, accounts?: NewModeOfPaymentAccount[]): Promise<ModeOfPayment> {
    return await db.transaction(async (tx) => {
      const [modeOfPayment] = await tx
        .update(modesOfPayment)
        .set({ ...modeOfPaymentData, updatedAt: new Date() })
        .where(eq(modesOfPayment.id, id))
        .returning();

      if (accounts !== undefined) {
        // Delete existing accounts
        await tx.delete(modeOfPaymentAccounts).where(eq(modeOfPaymentAccounts.modeOfPaymentId, id));

        // Insert new accounts
        if (accounts.length > 0) {
          const accountsToInsert = accounts.map((acc) => ({
            ...acc,
            modeOfPaymentId: id,
          })) as NewModeOfPaymentAccount[];
          await tx.insert(modeOfPaymentAccounts).values(accountsToInsert);
        }
      }

      return modeOfPayment;
    });
  }

  /**
   * Soft delete mode of payment (set isActive to false)
   */
  async delete(id: string): Promise<void> {
    await db
      .update(modesOfPayment)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(modesOfPayment.id, id));
  }
}

export const modeOfPaymentRepository = new ModeOfPaymentRepository();

