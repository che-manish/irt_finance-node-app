import { eq, and, like, or, gte, lte } from 'drizzle-orm';
import { db } from '../../../../../config/database';
import { journalEntries, journalEntryAccounts, JournalEntry, NewJournalEntry, JournalEntryAccount, NewJournalEntryAccount } from '../../../../../db/schema';
import { NotFoundError } from '../../../../../shared/utils/errors';

export class JournalEntryRepository {
  async findAll(filters?: {
    companyId?: string;
    voucherType?: string;
    status?: string;
    fromDate?: Date;
    toDate?: Date;
    search?: string;
    includeInactive?: boolean;
  }): Promise<JournalEntry[]> {
    const conditions = [];

    // Filter out inactive records by default
    if (!filters?.includeInactive) {
      conditions.push(eq(journalEntries.isActive, true));
    }

    if (filters?.companyId) {
      conditions.push(eq(journalEntries.companyId, filters.companyId));
    }

    if (filters?.voucherType) {
      conditions.push(eq(journalEntries.voucherType, filters.voucherType as any));
    }

    if (filters?.status) {
      conditions.push(eq(journalEntries.status, filters.status));
    }

    if (filters?.fromDate) {
      conditions.push(gte(journalEntries.postingDate, filters.fromDate.toISOString().split('T')[0]));
    }

    if (filters?.toDate) {
      conditions.push(lte(journalEntries.postingDate, filters.toDate.toISOString().split('T')[0]));
    }

    if (filters?.search) {
      conditions.push(
        or(
          like(journalEntries.title, `%${filters.search}%`),
          like(journalEntries.namingSeries, `%${filters.search}%`)
        )!
      );
    }

    return db
      .select()
      .from(journalEntries)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(journalEntries.postingDate, journalEntries.createdAt);
  }

  async findById(id: string, includeInactive: boolean = false): Promise<JournalEntry | null> {
    const conditions = [eq(journalEntries.id, id)];
    
    // Filter out inactive records by default
    if (!includeInactive) {
      conditions.push(eq(journalEntries.isActive, true));
    }

    const result = await db
      .select()
      .from(journalEntries)
      .where(and(...conditions))
      .limit(1);

    return result[0] || null;
  }

  async findAccountsByJournalEntryId(journalEntryId: string): Promise<JournalEntryAccount[]> {
    return db
      .select()
      .from(journalEntryAccounts)
      .where(eq(journalEntryAccounts.journalEntryId, journalEntryId))
      .orderBy(journalEntryAccounts.createdAt);
  }

  async create(data: NewJournalEntry, accounts: Omit<NewJournalEntryAccount, 'journalEntryId' | 'id' | 'createdAt'>[]): Promise<JournalEntry> {
    // Use transaction to ensure both journal entry and accounts are created together
    return await db.transaction(async (tx) => {
      // Insert journal entry
      const [journalEntry] = await tx
        .insert(journalEntries)
        .values({
          ...data,
          isActive: true, // Always active when created
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      if (!journalEntry) {
        throw new Error('Failed to create journal entry');
      }

      // Insert journal entry accounts
      if (accounts.length > 0) {
        const accountsToInsert = accounts.map(acc => ({
          ...acc,
          journalEntryId: journalEntry.id,
          createdAt: new Date(),
        }));
        
        await tx
          .insert(journalEntryAccounts)
          .values(accountsToInsert);
      }

      return journalEntry;
    });
  }

  async update(id: string, data: Partial<NewJournalEntry>): Promise<JournalEntry> {
    const result = await db
      .update(journalEntries)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(journalEntries.id, id))
      .returning();

    if (!result[0]) {
      throw new NotFoundError('Journal entry not found');
    }

    return result[0];
  }

  async updateAccounts(journalEntryId: string, accountsData: NewJournalEntryAccount[]): Promise<void> {
    // Delete existing accounts and insert new ones
    await db.transaction(async (tx) => {
      await tx
        .delete(journalEntryAccounts)
        .where(eq(journalEntryAccounts.journalEntryId, journalEntryId));

      if (accountsData.length > 0) {
        const accountsToInsert = accountsData.map(acc => ({
          ...acc,
          journalEntryId,
          createdAt: new Date(),
        }));
        
        await tx
          .insert(journalEntryAccounts)
          .values(accountsToInsert);
      }
    });
  }

  async delete(id: string): Promise<JournalEntry> {
    // Soft delete: Set isActive to false
    const result = await db
      .update(journalEntries)
      .set({
        isActive: false,
        updatedAt: new Date(),
      })
      .where(eq(journalEntries.id, id))
      .returning();

    if (!result[0]) {
      throw new NotFoundError('Journal entry not found');
    }

    return result[0];
  }

  async submit(id: string): Promise<JournalEntry> {
    const result = await db
      .update(journalEntries)
      .set({
        status: 'Submitted',
        updatedAt: new Date(),
      })
      .where(eq(journalEntries.id, id))
      .returning();

    if (!result[0]) {
      throw new NotFoundError('Journal entry not found');
    }

    return result[0];
  }

  async cancel(id: string): Promise<JournalEntry> {
    const result = await db
      .update(journalEntries)
      .set({
        status: 'Cancelled',
        updatedAt: new Date(),
      })
      .where(eq(journalEntries.id, id))
      .returning();

    if (!result[0]) {
      throw new NotFoundError('Journal entry not found');
    }

    return result[0];
  }
}

export const journalEntryRepository = new JournalEntryRepository();

