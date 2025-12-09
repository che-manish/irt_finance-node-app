import { db } from '../../../../../config/database';
import { bankAccounts, BankAccount, NewBankAccount } from '../../../../../db/schema';
import { eq, and, or, ilike } from 'drizzle-orm';

export class BankAccountRepository {
  /**
   * Find all bank accounts with filters
   */
  async findAll(filters?: {
    companyId?: string;
    partyType?: string;
    party?: string;
    isCompanyAccount?: boolean;
    isDefault?: boolean;
    isActive?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: BankAccount[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [];

    if (filters?.companyId) {
      conditions.push(eq(bankAccounts.companyId, filters.companyId));
    }

    if (filters?.partyType) {
      conditions.push(eq(bankAccounts.partyType, filters.partyType));
    }

    if (filters?.party) {
      conditions.push(eq(bankAccounts.party, filters.party));
    }

    if (filters?.isCompanyAccount !== undefined) {
      conditions.push(eq(bankAccounts.isCompanyAccount, filters.isCompanyAccount));
    }

    if (filters?.isDefault !== undefined) {
      conditions.push(eq(bankAccounts.isDefault, filters.isDefault));
    }

    // Default to showing only active accounts (isActive=true) unless explicitly requested
    if (filters?.isActive !== undefined) {
      conditions.push(eq(bankAccounts.isActive, filters.isActive));
    } else {
      // By default, only show active accounts
      conditions.push(eq(bankAccounts.isActive, true));
    }

    if (filters?.search) {
      conditions.push(
        or(
          ilike(bankAccounts.accountName, `%${filters.search}%`),
          ilike(bankAccounts.bankAccountNo || '', `%${filters.search}%`),
          ilike(bankAccounts.iban || '', `%${filters.search}%`)
        )!
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(bankAccounts)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(bankAccounts.accountName),
      db
        .select({ count: bankAccounts.id })
        .from(bankAccounts)
        .where(whereClause),
    ]);

    const total = totalResult.length;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as BankAccount[],
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find bank account by ID (only active by default)
   */
  async findById(id: string, includeInactive: boolean = false): Promise<BankAccount | null> {
    const conditions = [eq(bankAccounts.id, id)];
    
    if (!includeInactive) {
      conditions.push(eq(bankAccounts.isActive, true));
    }
    
    const [bankAccount] = await db
      .select()
      .from(bankAccounts)
      .where(and(...conditions))
      .limit(1);

    return bankAccount || null;
  }

  /**
   * Find bank accounts by company (only active by default)
   */
  async findByCompanyId(companyId: string, includeInactive: boolean = false): Promise<BankAccount[]> {
    const conditions = [eq(bankAccounts.companyId, companyId)];
    
    if (!includeInactive) {
      conditions.push(eq(bankAccounts.isActive, true));
    }
    
    return db
      .select()
      .from(bankAccounts)
      .where(and(...conditions))
      .orderBy(bankAccounts.accountName);
  }

  /**
   * Find bank accounts by party (only active by default)
   */
  async findByParty(partyType: string, party: string, includeInactive: boolean = false): Promise<BankAccount[]> {
    const conditions = [
      eq(bankAccounts.partyType, partyType),
      eq(bankAccounts.party, party)
    ];
    
    if (!includeInactive) {
      conditions.push(eq(bankAccounts.isActive, true));
    }
    
    return db
      .select()
      .from(bankAccounts)
      .where(and(...conditions))
      .orderBy(bankAccounts.accountName);
  }

  /**
   * Get default company bank account
   */
  async getDefaultCompanyAccount(companyId: string): Promise<BankAccount | null> {
    const [bankAccount] = await db
      .select()
      .from(bankAccounts)
      .where(
        and(
          eq(bankAccounts.companyId, companyId),
          eq(bankAccounts.isCompanyAccount, true),
          eq(bankAccounts.isDefault, true),
          eq(bankAccounts.isActive, true)
        )
      )
      .limit(1);

    return bankAccount || null;
  }

  /**
   * Create bank account
   */
  async create(data: NewBankAccount): Promise<BankAccount> {
    const [bankAccount] = await db
      .insert(bankAccounts)
      .values({
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return bankAccount;
  }

  /**
   * Update bank account
   */
  async update(id: string, data: Partial<NewBankAccount>): Promise<BankAccount> {
    const [bankAccount] = await db
      .update(bankAccounts)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(bankAccounts.id, id))
      .returning();

    return bankAccount;
  }

  /**
   * Delete bank account (soft delete - set isActive=false)
   */
  async delete(id: string): Promise<void> {
    await db
      .update(bankAccounts)
      .set({
        isActive: false,
        updatedAt: new Date(),
      })
      .where(eq(bankAccounts.id, id));
  }
}

export const bankAccountRepository = new BankAccountRepository();

