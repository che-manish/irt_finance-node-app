import { eq, and, like, or, gte, lte } from 'drizzle-orm';
import { db } from '../../../../../config/database';
import {
  paymentEntries,
  paymentEntryReferences,
  PaymentEntry,
  NewPaymentEntry,
  PaymentEntryReference,
  NewPaymentEntryReference,
} from '../../../../../db/schema';
import { NotFoundError } from '../../../../../shared/utils/errors';

export class PaymentEntryRepository {
  async findAll(filters?: {
    companyId?: string;
    paymentType?: string;
    status?: string;
    partyType?: string;
    party?: string;
    fromDate?: Date;
    toDate?: Date;
    search?: string;
    includeInactive?: boolean;
  }): Promise<PaymentEntry[]> {
    const conditions = [];

    // Filter out inactive records by default
    if (!filters?.includeInactive) {
      conditions.push(eq(paymentEntries.isActive, true));
    }

    if (filters?.companyId) {
      conditions.push(eq(paymentEntries.companyId, filters.companyId));
    }

    if (filters?.paymentType) {
      conditions.push(eq(paymentEntries.paymentType, filters.paymentType as any));
    }

    if (filters?.status) {
      conditions.push(eq(paymentEntries.status, filters.status));
    }

    if (filters?.partyType) {
      conditions.push(eq(paymentEntries.partyType, filters.partyType));
    }

    if (filters?.party) {
      conditions.push(eq(paymentEntries.party, filters.party));
    }

    if (filters?.fromDate) {
      conditions.push(gte(paymentEntries.postingDate, filters.fromDate.toISOString().split('T')[0]));
    }

    if (filters?.toDate) {
      conditions.push(lte(paymentEntries.postingDate, filters.toDate.toISOString().split('T')[0]));
    }

    if (filters?.search) {
      conditions.push(
        or(
          like(paymentEntries.referenceNo, `%${filters.search}%`),
          like(paymentEntries.partyName, `%${filters.search}%`),
          like(paymentEntries.namingSeries, `%${filters.search}%`)
        )!
      );
    }

    return db
      .select()
      .from(paymentEntries)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(paymentEntries.postingDate, paymentEntries.createdAt);
  }

  async findById(id: string, includeInactive: boolean = false): Promise<PaymentEntry | null> {
    const conditions = [eq(paymentEntries.id, id)];
    
    // Filter out inactive records by default
    if (!includeInactive) {
      conditions.push(eq(paymentEntries.isActive, true));
    }

    const result = await db
      .select()
      .from(paymentEntries)
      .where(and(...conditions))
      .limit(1);

    return result[0] || null;
  }

  async findReferencesByPaymentEntryId(paymentEntryId: string): Promise<PaymentEntryReference[]> {
    return db
      .select()
      .from(paymentEntryReferences)
      .where(eq(paymentEntryReferences.paymentEntryId, paymentEntryId))
      .orderBy(paymentEntryReferences.createdAt);
  }

  async create(
    data: NewPaymentEntry,
    references: Omit<NewPaymentEntryReference, 'paymentEntryId' | 'id' | 'createdAt'>[]
  ): Promise<PaymentEntry> {
    return await db.transaction(async (tx) => {
      // Insert payment entry
      const [paymentEntry] = await tx
        .insert(paymentEntries)
        .values({
          ...data,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      if (!paymentEntry) {
        throw new Error('Failed to create payment entry');
      }

      // Insert references if provided
      if (references.length > 0) {
        await tx.insert(paymentEntryReferences).values(
          references.map((ref) => ({
            ...ref,
            paymentEntryId: paymentEntry.id,
            createdAt: new Date(),
          }))
        );
      }

      return paymentEntry;
    });
  }

  async update(id: string, data: Partial<NewPaymentEntry>): Promise<PaymentEntry> {
    const [updated] = await db
      .update(paymentEntries)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(paymentEntries.id, id))
      .returning();

    if (!updated) {
      throw new NotFoundError('Payment entry not found');
    }

    return updated;
  }

  async updateReferences(
    paymentEntryId: string,
    references: Omit<NewPaymentEntryReference, 'paymentEntryId' | 'id' | 'createdAt'>[]
  ): Promise<void> {
    await db.transaction(async (tx) => {
      // Delete existing references
      await tx
        .delete(paymentEntryReferences)
        .where(eq(paymentEntryReferences.paymentEntryId, paymentEntryId));

      // Insert new references
      if (references.length > 0) {
        await tx.insert(paymentEntryReferences).values(
          references.map((ref) => ({
            ...ref,
            paymentEntryId,
            createdAt: new Date(),
          }))
        );
      }
    });
  }

  async delete(id: string): Promise<PaymentEntry> {
    // Soft delete by setting isActive to false
    return this.update(id, { isActive: false });
  }

  async submit(id: string): Promise<PaymentEntry> {
    return this.update(id, { status: 'Submitted' });
  }

  async cancel(id: string): Promise<PaymentEntry> {
    return this.update(id, { status: 'Cancelled' });
  }
}

export const paymentEntryRepository = new PaymentEntryRepository();

