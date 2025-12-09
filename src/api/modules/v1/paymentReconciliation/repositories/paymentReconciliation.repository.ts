import { db } from '../../../../../config/database';
import {
  paymentReconciliations,
  paymentReconciliationInvoices,
  paymentReconciliationPayments,
  paymentReconciliationAllocations,
  PaymentReconciliation,
  NewPaymentReconciliation,
  NewPaymentReconciliationInvoice,
  NewPaymentReconciliationPayment,
  NewPaymentReconciliationAllocation,
} from '../../../../../db/schema';
import { eq, and, or, ilike } from 'drizzle-orm';

export class PaymentReconciliationRepository {
  /**
   * Find all payment reconciliations with filters
   */
  async findAll(filters?: {
    companyId?: string;
    partyType?: string;
    party?: string;
    receivablePayableAccountId?: string;
    status?: 'Draft' | 'Reconciled' | 'Cancelled';
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: PaymentReconciliation[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [eq(paymentReconciliations.isActive, true)];

    if (filters?.companyId) {
      conditions.push(eq(paymentReconciliations.companyId, filters.companyId));
    }

    if (filters?.partyType) {
      conditions.push(eq(paymentReconciliations.partyType, filters.partyType));
    }

    if (filters?.party) {
      conditions.push(eq(paymentReconciliations.party, filters.party));
    }

    if (filters?.receivablePayableAccountId) {
      conditions.push(eq(paymentReconciliations.receivablePayableAccountId, filters.receivablePayableAccountId));
    }

    if (filters?.status) {
      conditions.push(eq(paymentReconciliations.status, filters.status));
    }

    if (filters?.search) {
      conditions.push(
        or(
          ilike(paymentReconciliations.party, `%${filters.search}%`),
          ilike(paymentReconciliations.remarks || '', `%${filters.search}%`)
        )!
      );
    }

    const whereClause = and(...conditions);

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(paymentReconciliations)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(paymentReconciliations.createdAt),
      db
        .select({ count: paymentReconciliations.id })
        .from(paymentReconciliations)
        .where(whereClause),
    ]);

    const total = totalResult.length;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as PaymentReconciliation[],
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find payment reconciliation by ID
   */
  async findById(id: string): Promise<PaymentReconciliation | null> {
    const [paymentReconciliation] = await db
      .select()
      .from(paymentReconciliations)
      .where(and(eq(paymentReconciliations.id, id), eq(paymentReconciliations.isActive, true)))
      .limit(1);
    return paymentReconciliation || null;
  }

  /**
   * Find invoices by payment reconciliation ID
   */
  async findInvoicesByPaymentReconciliationId(paymentReconciliationId: string) {
    return db
      .select()
      .from(paymentReconciliationInvoices)
      .where(eq(paymentReconciliationInvoices.paymentReconciliationId, paymentReconciliationId));
  }

  /**
   * Find payments by payment reconciliation ID
   */
  async findPaymentsByPaymentReconciliationId(paymentReconciliationId: string) {
    return db
      .select()
      .from(paymentReconciliationPayments)
      .where(eq(paymentReconciliationPayments.paymentReconciliationId, paymentReconciliationId));
  }

  /**
   * Find allocations by payment reconciliation ID
   */
  async findAllocationsByPaymentReconciliationId(paymentReconciliationId: string) {
    return db
      .select()
      .from(paymentReconciliationAllocations)
      .where(eq(paymentReconciliationAllocations.paymentReconciliationId, paymentReconciliationId));
  }

  /**
   * Create payment reconciliation with child records
   */
  async create(
    paymentReconciliationData: NewPaymentReconciliation,
    invoices?: NewPaymentReconciliationInvoice[],
    payments?: NewPaymentReconciliationPayment[],
    allocations?: NewPaymentReconciliationAllocation[]
  ): Promise<PaymentReconciliation> {
    return await db.transaction(async (tx) => {
      const [paymentReconciliation] = await tx
        .insert(paymentReconciliations)
        .values(paymentReconciliationData)
        .returning();

      if (invoices && invoices.length > 0) {
        const invoicesToInsert = invoices.map((inv) => ({
          ...inv,
          paymentReconciliationId: paymentReconciliation.id,
        })) as NewPaymentReconciliationInvoice[];
        await tx.insert(paymentReconciliationInvoices).values(invoicesToInsert);
      }

      if (payments && payments.length > 0) {
        const paymentsToInsert = payments.map((pay) => ({
          ...pay,
          paymentReconciliationId: paymentReconciliation.id,
        })) as NewPaymentReconciliationPayment[];
        await tx.insert(paymentReconciliationPayments).values(paymentsToInsert);
      }

      if (allocations && allocations.length > 0) {
        const allocationsToInsert = allocations.map((alloc) => ({
          ...alloc,
          paymentReconciliationId: paymentReconciliation.id,
        })) as NewPaymentReconciliationAllocation[];
        await tx.insert(paymentReconciliationAllocations).values(allocationsToInsert);
      }

      return paymentReconciliation;
    });
  }

  /**
   * Update payment reconciliation with child records
   */
  async update(
    id: string,
    paymentReconciliationData: Partial<NewPaymentReconciliation>,
    invoices?: NewPaymentReconciliationInvoice[],
    payments?: NewPaymentReconciliationPayment[],
    allocations?: NewPaymentReconciliationAllocation[]
  ): Promise<PaymentReconciliation> {
    return await db.transaction(async (tx) => {
      const [paymentReconciliation] = await tx
        .update(paymentReconciliations)
        .set({ ...paymentReconciliationData, updatedAt: new Date() })
        .where(eq(paymentReconciliations.id, id))
        .returning();

      if (invoices !== undefined) {
        await tx.delete(paymentReconciliationInvoices).where(eq(paymentReconciliationInvoices.paymentReconciliationId, id));
        if (invoices.length > 0) {
          const invoicesToInsert = invoices.map((inv) => ({
            ...inv,
            paymentReconciliationId: id,
          })) as NewPaymentReconciliationInvoice[];
          await tx.insert(paymentReconciliationInvoices).values(invoicesToInsert);
        }
      }

      if (payments !== undefined) {
        await tx.delete(paymentReconciliationPayments).where(eq(paymentReconciliationPayments.paymentReconciliationId, id));
        if (payments.length > 0) {
          const paymentsToInsert = payments.map((pay) => ({
            ...pay,
            paymentReconciliationId: id,
          })) as NewPaymentReconciliationPayment[];
          await tx.insert(paymentReconciliationPayments).values(paymentsToInsert);
        }
      }

      if (allocations !== undefined) {
        await tx.delete(paymentReconciliationAllocations).where(eq(paymentReconciliationAllocations.paymentReconciliationId, id));
        if (allocations.length > 0) {
          const allocationsToInsert = allocations.map((alloc) => ({
            ...alloc,
            paymentReconciliationId: id,
          })) as NewPaymentReconciliationAllocation[];
          await tx.insert(paymentReconciliationAllocations).values(allocationsToInsert);
        }
      }

      return paymentReconciliation;
    });
  }

  /**
   * Soft delete payment reconciliation (set isActive to false)
   */
  async delete(id: string): Promise<void> {
    await db
      .update(paymentReconciliations)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(paymentReconciliations.id, id));
  }
}

export const paymentReconciliationRepository = new PaymentReconciliationRepository();

