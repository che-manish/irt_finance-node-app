import { eq, and, like, or, gte, lte } from 'drizzle-orm';
import { db } from '../../../../../config/database';
import {
  purchaseInvoices,
  purchaseInvoiceItems,
  PurchaseInvoice,
  NewPurchaseInvoice,
  PurchaseInvoiceItem,
  NewPurchaseInvoiceItem,
} from '../../../../../db/schema';
import { NotFoundError } from '../../../../../shared/utils/errors';

export class PurchaseInvoiceRepository {
  async findAll(filters?: {
    companyId?: string;
    supplier?: string;
    status?: string;
    isReturn?: boolean;
    fromDate?: Date;
    toDate?: Date;
    search?: string;
    includeInactive?: boolean;
  }): Promise<PurchaseInvoice[]> {
    const conditions = [];

    // Filter out inactive records by default
    if (!filters?.includeInactive) {
      conditions.push(eq(purchaseInvoices.isActive, true));
    }

    if (filters?.companyId) {
      conditions.push(eq(purchaseInvoices.companyId, filters.companyId));
    }

    if (filters?.supplier) {
      conditions.push(eq(purchaseInvoices.supplier, filters.supplier));
    }

    if (filters?.status) {
      conditions.push(eq(purchaseInvoices.status, filters.status));
    }

    if (filters?.isReturn !== undefined) {
      conditions.push(eq(purchaseInvoices.isReturn, filters.isReturn));
    }

    if (filters?.fromDate) {
      conditions.push(gte(purchaseInvoices.postingDate, filters.fromDate.toISOString().split('T')[0]));
    }

    if (filters?.toDate) {
      conditions.push(lte(purchaseInvoices.postingDate, filters.toDate.toISOString().split('T')[0]));
    }

    if (filters?.search) {
      conditions.push(
        or(
          like(purchaseInvoices.supplierName, `%${filters.search}%`),
          like(purchaseInvoices.billNo, `%${filters.search}%`),
          like(purchaseInvoices.namingSeries, `%${filters.search}%`)
        )!
      );
    }

    return db
      .select()
      .from(purchaseInvoices)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(purchaseInvoices.postingDate, purchaseInvoices.createdAt);
  }

  async findById(id: string, includeInactive: boolean = false): Promise<PurchaseInvoice | null> {
    const conditions = [eq(purchaseInvoices.id, id)];
    
    // Filter out inactive records by default
    if (!includeInactive) {
      conditions.push(eq(purchaseInvoices.isActive, true));
    }

    const result = await db
      .select()
      .from(purchaseInvoices)
      .where(and(...conditions))
      .limit(1);

    return result[0] || null;
  }

  async findItemsByPurchaseInvoiceId(purchaseInvoiceId: string): Promise<PurchaseInvoiceItem[]> {
    return db
      .select()
      .from(purchaseInvoiceItems)
      .where(eq(purchaseInvoiceItems.purchaseInvoiceId, purchaseInvoiceId))
      .orderBy(purchaseInvoiceItems.createdAt);
  }

  async create(
    data: NewPurchaseInvoice,
    items: Omit<NewPurchaseInvoiceItem, 'purchaseInvoiceId' | 'id' | 'createdAt'>[]
  ): Promise<PurchaseInvoice> {
    return await db.transaction(async (tx) => {
      // Insert purchase invoice
      const [purchaseInvoice] = await tx
        .insert(purchaseInvoices)
        .values({
          ...data,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      if (!purchaseInvoice) {
        throw new Error('Failed to create purchase invoice');
      }

      // Insert items if provided
      if (items.length > 0) {
        await tx.insert(purchaseInvoiceItems).values(
          items.map((item) => ({
            ...item,
            purchaseInvoiceId: purchaseInvoice.id,
            createdAt: new Date(),
          }))
        );
      }

      return purchaseInvoice;
    });
  }

  async update(id: string, data: Partial<NewPurchaseInvoice>): Promise<PurchaseInvoice> {
    const [updated] = await db
      .update(purchaseInvoices)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(purchaseInvoices.id, id))
      .returning();

    if (!updated) {
      throw new NotFoundError('Purchase invoice not found');
    }

    return updated;
  }

  async updateItems(
    purchaseInvoiceId: string,
    items: Omit<NewPurchaseInvoiceItem, 'purchaseInvoiceId' | 'id' | 'createdAt'>[]
  ): Promise<void> {
    await db.transaction(async (tx) => {
      // Delete existing items
      await tx
        .delete(purchaseInvoiceItems)
        .where(eq(purchaseInvoiceItems.purchaseInvoiceId, purchaseInvoiceId));

      // Insert new items
      if (items.length > 0) {
        await tx.insert(purchaseInvoiceItems).values(
          items.map((item) => ({
            ...item,
            purchaseInvoiceId,
            createdAt: new Date(),
          }))
        );
      }
    });
  }

  async delete(id: string): Promise<PurchaseInvoice> {
    // Soft delete by setting isActive to false
    return this.update(id, { isActive: false });
  }

  async submit(id: string): Promise<PurchaseInvoice> {
    return this.update(id, { status: 'Submitted' });
  }

  async cancel(id: string): Promise<PurchaseInvoice> {
    return this.update(id, { status: 'Cancelled' });
  }
}

export const purchaseInvoiceRepository = new PurchaseInvoiceRepository();

