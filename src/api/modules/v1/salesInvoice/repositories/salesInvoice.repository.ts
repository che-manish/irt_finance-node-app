import { eq, and, like, or, gte, lte } from 'drizzle-orm';
import { db } from '../../../../../config/database';
import {
  salesInvoices,
  salesInvoiceItems,
  SalesInvoice,
  NewSalesInvoice,
  SalesInvoiceItem,
  NewSalesInvoiceItem,
} from '../../../../../db/schema';
import { NotFoundError } from '../../../../../shared/utils/errors';

export class SalesInvoiceRepository {
  async findAll(filters?: {
    companyId?: string;
    customer?: string;
    status?: string;
    isReturn?: boolean;
    fromDate?: Date;
    toDate?: Date;
    search?: string;
    includeInactive?: boolean;
  }): Promise<SalesInvoice[]> {
    const conditions = [];

    // Filter out inactive records by default
    if (!filters?.includeInactive) {
      conditions.push(eq(salesInvoices.isActive, true));
    }

    if (filters?.companyId) {
      conditions.push(eq(salesInvoices.companyId, filters.companyId));
    }

    if (filters?.customer) {
      conditions.push(eq(salesInvoices.customer, filters.customer));
    }

    if (filters?.status) {
      conditions.push(eq(salesInvoices.status, filters.status));
    }

    if (filters?.isReturn !== undefined) {
      conditions.push(eq(salesInvoices.isReturn, filters.isReturn));
    }

    if (filters?.fromDate) {
      conditions.push(gte(salesInvoices.postingDate, filters.fromDate.toISOString().split('T')[0]));
    }

    if (filters?.toDate) {
      conditions.push(lte(salesInvoices.postingDate, filters.toDate.toISOString().split('T')[0]));
    }

    if (filters?.search) {
      conditions.push(
        or(
          like(salesInvoices.customerName, `%${filters.search}%`),
          like(salesInvoices.namingSeries, `%${filters.search}%`)
        )!
      );
    }

    return db
      .select()
      .from(salesInvoices)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(salesInvoices.postingDate, salesInvoices.createdAt);
  }

  async findById(id: string, includeInactive: boolean = false): Promise<SalesInvoice | null> {
    const conditions = [eq(salesInvoices.id, id)];
    
    // Filter out inactive records by default
    if (!includeInactive) {
      conditions.push(eq(salesInvoices.isActive, true));
    }

    const result = await db
      .select()
      .from(salesInvoices)
      .where(and(...conditions))
      .limit(1);

    return result[0] || null;
  }

  async findItemsBySalesInvoiceId(salesInvoiceId: string): Promise<SalesInvoiceItem[]> {
    return db
      .select()
      .from(salesInvoiceItems)
      .where(eq(salesInvoiceItems.salesInvoiceId, salesInvoiceId))
      .orderBy(salesInvoiceItems.createdAt);
  }

  async create(
    data: NewSalesInvoice,
    items: Omit<NewSalesInvoiceItem, 'salesInvoiceId' | 'id' | 'createdAt'>[]
  ): Promise<SalesInvoice> {
    return await db.transaction(async (tx) => {
      // Insert sales invoice
      const [salesInvoice] = await tx
        .insert(salesInvoices)
        .values({
          ...data,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      if (!salesInvoice) {
        throw new Error('Failed to create sales invoice');
      }

      // Insert items if provided
      if (items.length > 0) {
        await tx.insert(salesInvoiceItems).values(
          items.map((item) => ({
            ...item,
            salesInvoiceId: salesInvoice.id,
            createdAt: new Date(),
          }))
        );
      }

      return salesInvoice;
    });
  }

  async update(id: string, data: Partial<NewSalesInvoice>): Promise<SalesInvoice> {
    const [updated] = await db
      .update(salesInvoices)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(salesInvoices.id, id))
      .returning();

    if (!updated) {
      throw new NotFoundError('Sales invoice not found');
    }

    return updated;
  }

  async updateItems(
    salesInvoiceId: string,
    items: Omit<NewSalesInvoiceItem, 'salesInvoiceId' | 'id' | 'createdAt'>[]
  ): Promise<void> {
    await db.transaction(async (tx) => {
      // Delete existing items
      await tx
        .delete(salesInvoiceItems)
        .where(eq(salesInvoiceItems.salesInvoiceId, salesInvoiceId));

      // Insert new items
      if (items.length > 0) {
        await tx.insert(salesInvoiceItems).values(
          items.map((item) => ({
            ...item,
            salesInvoiceId,
            createdAt: new Date(),
          }))
        );
      }
    });
  }

  async delete(id: string): Promise<SalesInvoice> {
    // Soft delete by setting isActive to false
    return this.update(id, { isActive: false });
  }

  async submit(id: string): Promise<SalesInvoice> {
    return this.update(id, { status: 'Submitted' });
  }

  async cancel(id: string): Promise<SalesInvoice> {
    return this.update(id, { status: 'Cancelled' });
  }
}

export const salesInvoiceRepository = new SalesInvoiceRepository();

