import { eq, and, like, or } from 'drizzle-orm';
import { db } from '../../../../../config/database';
import { accounts, Account, NewAccount } from '../../../../../db/schema';
import { NotFoundError } from '../../../../../shared/utils/errors';
import { balanceService } from '../../../../../core/services/balance.service';

export class AccountRepository {
  async findAll(filters?: {
    companyId?: string;
    rootType?: string;
    isGroup?: boolean;
    search?: string;
    includeDisabled?: boolean;
  }): Promise<Account[]> {
    const conditions = [];

    if (filters?.companyId) {
      conditions.push(eq(accounts.companyId, filters.companyId));
    }

    if (filters?.rootType) {
      conditions.push(eq(accounts.rootType, filters.rootType as any));
    }

    if (filters?.isGroup !== undefined) {
      conditions.push(eq(accounts.isGroup, filters.isGroup));
    }

    // By default, exclude inactive (soft-deleted) accounts unless explicitly requested
    if (!filters?.includeDisabled) {
      conditions.push(eq(accounts.isActive, true));
    }

    if (filters?.search) {
      conditions.push(
        or(
          like(accounts.accountName, `%${filters.search}%`),
          like(accounts.accountNumber, `%${filters.search}%`)
        )!
      );
    }

    const result = await db
      .select()
      .from(accounts)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(accounts.accountName);

    return result;
  }

  async findById(id: string, includeDisabled: boolean = false): Promise<Account | null> {
    const conditions = [eq(accounts.id, id)];
    
    if (!includeDisabled) {
      conditions.push(eq(accounts.isActive, true));
    }

    const result = await db
      .select()
      .from(accounts)
      .where(and(...conditions))
      .limit(1);

    return result[0] || null;
  }

  async findByCompanyId(companyId: string, includeDisabled: boolean = false): Promise<Account[]> {
    const conditions = [eq(accounts.companyId, companyId)];
    
    if (!includeDisabled) {
      conditions.push(eq(accounts.isActive, true));
    }

    return db
      .select()
      .from(accounts)
      .where(and(...conditions))
      .orderBy(accounts.accountName);
  }

  async findByParentId(parentId: string, includeDisabled: boolean = false): Promise<Account[]> {
    const conditions = [eq(accounts.parentAccountId, parentId)];
    
    if (!includeDisabled) {
      conditions.push(eq(accounts.isActive, true));
    }

    return db
      .select()
      .from(accounts)
      .where(and(...conditions))
      .orderBy(accounts.accountName);
  }

  async create(data: NewAccount): Promise<Account> {
    const result = await db
      .insert(accounts)
      .values({
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    if (!result[0]) {
      throw new Error('Failed to create account');
    }

    return result[0];
  }

  async update(id: string, data: Partial<NewAccount>): Promise<Account> {
    const result = await db
      .update(accounts)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(accounts.id, id))
      .returning();

    if (!result[0]) {
      throw new NotFoundError('Account not found');
    }

    return result[0];
  }

  // Note: Soft delete is handled via update() method by setting isActive=false
  // This method is kept for potential future use but not recommended
  async delete(id: string): Promise<void> {
    const result = await db
      .delete(accounts)
      .where(eq(accounts.id, id))
      .returning();

    if (!result[0]) {
      throw new NotFoundError('Account not found');
    }
  }

  async getAccountBalance(accountId: string, asOfDate?: Date): Promise<number> {
    return balanceService.getAccountBalance(accountId, asOfDate);
  }

  async checkIfAccountHasTransactions(accountId: string): Promise<boolean> {
    const { glEntries } = await import('../../../../../db/schema');
    const { eq, sql } = await import('drizzle-orm');
    
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(glEntries)
      .where(eq(glEntries.accountId, accountId))
      .limit(1);

    return Number(result[0]?.count || 0) > 0;
  }
}

export const accountRepository = new AccountRepository();

