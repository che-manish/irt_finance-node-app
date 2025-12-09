import { db } from '../../../../../config/database';
import { bankReconciliations, bankReconciliationEntries, BankReconciliation, NewBankReconciliation, NewBankReconciliationEntry } from '../../../../../db/schema';
import { eq, and, gte, lte } from 'drizzle-orm';

export class BankReconciliationRepository {
  /**
   * Find all bank reconciliations with filters
   */
  async findAll(filters?: {
    companyId?: string;
    bankAccountId?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: BankReconciliation[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [eq(bankReconciliations.isActive, true)];

    if (filters?.companyId) {
      conditions.push(eq(bankReconciliations.companyId, filters.companyId));
    }

    if (filters?.bankAccountId) {
      conditions.push(eq(bankReconciliations.bankAccountId, filters.bankAccountId));
    }

    if (filters?.status) {
      conditions.push(eq(bankReconciliations.status, filters.status));
    }

    if (filters?.fromDate) {
      conditions.push(gte(bankReconciliations.fromDate, filters.fromDate));
    }

    if (filters?.toDate) {
      conditions.push(lte(bankReconciliations.toDate, filters.toDate));
    }

    const whereClause = and(...conditions);

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(bankReconciliations)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(bankReconciliations.toDate, bankReconciliations.createdAt),
      db
        .select({ count: bankReconciliations.id })
        .from(bankReconciliations)
        .where(whereClause),
    ]);

    const total = totalResult.length;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as BankReconciliation[],
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find bank reconciliation by ID
   */
  async findById(id: string): Promise<BankReconciliation | null> {
    const [bankReconciliation] = await db
      .select()
      .from(bankReconciliations)
      .where(and(eq(bankReconciliations.id, id), eq(bankReconciliations.isActive, true)))
      .limit(1);

    return bankReconciliation || null;
  }

  /**
   * Get entries for bank reconciliation
   */
  async getEntries(bankReconciliationId: string): Promise<typeof bankReconciliationEntries.$inferSelect[]> {
    return db
      .select()
      .from(bankReconciliationEntries)
      .where(eq(bankReconciliationEntries.bankReconciliationId, bankReconciliationId))
      .orderBy(bankReconciliationEntries.postingDate, bankReconciliationEntries.createdAt);
  }

  /**
   * Get GL entries for bank reconciliation (matching entries from GL)
   * Replicates Frappe's get_entries() function for bank reconciliation statement
   */
  async getGLEntriesForReconciliation(
    accountId: string,
    companyId: string,
    fromDate: string,
    toDate: string,
    filterByReferenceDate?: boolean,
    fromReferenceDate?: string,
    toReferenceDate?: string
  ) {
    const { glEntries } = await import('../../../../../db/schema/ledger/glEntry');
    const { and, eq, lte, gte } = await import('drizzle-orm');

    const conditions = [
      eq(glEntries.accountId, accountId),
      eq(glEntries.companyId, companyId),
      eq(glEntries.isCancelled, false),
      lte(glEntries.postingDate, toDate),
    ];

    // Filter by reference date if enabled
    if (filterByReferenceDate && fromReferenceDate && toReferenceDate) {
      // For Journal Entry, use cheque_date as reference_date
      // For Payment Entry, use reference_date
      // This is simplified - in Frappe it's more complex
      conditions.push(gte(glEntries.postingDate, fromReferenceDate));
      conditions.push(lte(glEntries.postingDate, toReferenceDate));
    } else {
      conditions.push(gte(glEntries.postingDate, fromDate));
    }

    // Get entries that are not cleared (clearance_date is null or after toDate)
    // Frappe logic: ifnull(clearance_date, '4000-01-01') > report_date
    // We'll get entries where clearance_date is null or clearance_date > toDate

    return db
      .select()
      .from(glEntries)
      .where(and(...conditions))
      .orderBy(glEntries.postingDate, glEntries.createdAt);
  }

  /**
   * Create bank reconciliation
   */
  async create(data: NewBankReconciliation, entries?: NewBankReconciliationEntry[]): Promise<BankReconciliation> {
    const [bankReconciliation] = await db
      .insert(bankReconciliations)
      .values({
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    // Create entries if provided
    if (entries && entries.length > 0) {
      await db.insert(bankReconciliationEntries).values(
        entries.map(entry => ({
          ...entry,
          bankReconciliationId: bankReconciliation.id,
          createdAt: new Date(),
        }))
      );
    }

    return bankReconciliation;
  }

  /**
   * Update bank reconciliation
   */
  async update(id: string, data: Partial<NewBankReconciliation>, entries?: NewBankReconciliationEntry[]): Promise<BankReconciliation> {
    const [bankReconciliation] = await db
      .update(bankReconciliations)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(bankReconciliations.id, id))
      .returning();

    // Update entries if provided
    if (entries !== undefined) {
      // Delete existing entries
      await db.delete(bankReconciliationEntries).where(eq(bankReconciliationEntries.bankReconciliationId, id));

      // Create new entries
      if (entries.length > 0) {
        await db.insert(bankReconciliationEntries).values(
          entries.map(entry => ({
            ...entry,
            bankReconciliationId: id,
            createdAt: new Date(),
          }))
        );
      }
    }

    return bankReconciliation;
  }

  /**
   * Delete bank reconciliation (soft delete)
   */
  async delete(id: string): Promise<void> {
    await db
      .update(bankReconciliations)
      .set({
        isActive: false,
        updatedAt: new Date(),
      })
      .where(eq(bankReconciliations.id, id));
  }

  /**
   * Update reconciliation status
   */
  async updateStatus(id: string, status: string): Promise<BankReconciliation> {
    const [bankReconciliation] = await db
      .update(bankReconciliations)
      .set({
        status,
        updatedAt: new Date(),
      })
      .where(eq(bankReconciliations.id, id))
      .returning();

    return bankReconciliation;
  }
}

export const bankReconciliationRepository = new BankReconciliationRepository();


