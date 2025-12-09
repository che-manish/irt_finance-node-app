import { db } from '../../../../../config/database';
import { accountClosingBalances, AccountClosingBalance, NewAccountClosingBalance } from '../../../../../db/schema';
import { eq, and, gte, lte } from 'drizzle-orm';

export class AccountClosingBalanceRepository {
  /**
   * Find all account closing balances with filters
   */
  async findAll(filters?: {
    companyId?: string;
    accountId?: string;
    costCenterId?: string;
    financeBookId?: string;
    periodClosingVoucher?: string;
    fromDate?: string;
    toDate?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: AccountClosingBalance[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [eq(accountClosingBalances.isActive, true)];

    if (filters?.companyId) {
      conditions.push(eq(accountClosingBalances.companyId, filters.companyId));
    }

    if (filters?.accountId) {
      conditions.push(eq(accountClosingBalances.accountId, filters.accountId));
    }

    if (filters?.costCenterId) {
      conditions.push(eq(accountClosingBalances.costCenterId, filters.costCenterId));
    }

    if (filters?.financeBookId) {
      conditions.push(eq(accountClosingBalances.financeBookId, filters.financeBookId));
    }

    if (filters?.periodClosingVoucher) {
      conditions.push(eq(accountClosingBalances.periodClosingVoucher, filters.periodClosingVoucher));
    }

    if (filters?.fromDate) {
      conditions.push(gte(accountClosingBalances.closingDate, filters.fromDate));
    }

    if (filters?.toDate) {
      conditions.push(lte(accountClosingBalances.closingDate, filters.toDate));
    }

    const whereClause = and(...conditions);

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(accountClosingBalances)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(accountClosingBalances.closingDate, accountClosingBalances.createdAt),
      db
        .select({ count: accountClosingBalances.id })
        .from(accountClosingBalances)
        .where(whereClause),
    ]);

    const total = totalResult.length;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as AccountClosingBalance[],
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find account closing balance by ID
   */
  async findById(id: string): Promise<AccountClosingBalance | null> {
    const [closingBalance] = await db
      .select()
      .from(accountClosingBalances)
      .where(and(eq(accountClosingBalances.id, id), eq(accountClosingBalances.isActive, true)))
      .limit(1);
    return closingBalance || null;
  }

  /**
   * Create account closing balance
   */
  async create(closingBalanceData: NewAccountClosingBalance): Promise<AccountClosingBalance> {
    const [closingBalance] = await db.insert(accountClosingBalances).values(closingBalanceData).returning();
    return closingBalance;
  }

  /**
   * Update account closing balance
   */
  async update(id: string, closingBalanceData: Partial<NewAccountClosingBalance>): Promise<AccountClosingBalance> {
    const [closingBalance] = await db
      .update(accountClosingBalances)
      .set({ ...closingBalanceData, updatedAt: new Date() })
      .where(eq(accountClosingBalances.id, id))
      .returning();
    return closingBalance;
  }

  /**
   * Soft delete account closing balance (set isActive to false)
   */
  async delete(id: string): Promise<void> {
    await db
      .update(accountClosingBalances)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(accountClosingBalances.id, id));
  }
}

export const accountClosingBalanceRepository = new AccountClosingBalanceRepository();

