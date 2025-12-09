import { db } from '../../../../../config/database';
import { paymentTerms, PaymentTerm, NewPaymentTerm } from '../../../../../db/schema';
import { eq, and, or, ilike } from 'drizzle-orm';

export class PaymentTermRepository {
  /**
   * Find all payment terms with filters
   */
  async findAll(filters?: {
    search?: string;
    dueDateBasedOn?: 'Day(s) after invoice date' | 'Day(s) after the end of the invoice month' | 'Month(s) after the end of the invoice month';
    discountType?: 'Percentage' | 'Amount';
    modeOfPayment?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: PaymentTerm[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [eq(paymentTerms.isActive, true)];

    if (filters?.dueDateBasedOn) {
      conditions.push(eq(paymentTerms.dueDateBasedOn, filters.dueDateBasedOn));
    }

    if (filters?.discountType) {
      conditions.push(eq(paymentTerms.discountType, filters.discountType));
    }

    if (filters?.modeOfPayment) {
      conditions.push(eq(paymentTerms.modeOfPayment, filters.modeOfPayment));
    }

    if (filters?.search) {
      conditions.push(
        or(
          ilike(paymentTerms.paymentTermName, `%${filters.search}%`),
          ilike(paymentTerms.description || '', `%${filters.search}%`)
        )!
      );
    }

    const whereClause = and(...conditions);

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(paymentTerms)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(paymentTerms.paymentTermName),
      db
        .select({ count: paymentTerms.id })
        .from(paymentTerms)
        .where(whereClause),
    ]);

    const total = totalResult.length;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as PaymentTerm[],
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find payment term by ID
   */
  async findById(id: string): Promise<PaymentTerm | null> {
    const [paymentTerm] = await db
      .select()
      .from(paymentTerms)
      .where(and(eq(paymentTerms.id, id), eq(paymentTerms.isActive, true)))
      .limit(1);
    return paymentTerm || null;
  }

  /**
   * Find payment term by name
   */
  async findByName(paymentTermName: string, excludeId?: string): Promise<PaymentTerm | null> {
    const conditions = [eq(paymentTerms.paymentTermName, paymentTermName), eq(paymentTerms.isActive, true)];
    if (excludeId) {
      conditions.push(eq(paymentTerms.id, excludeId));
    }
    const [paymentTerm] = await db
      .select()
      .from(paymentTerms)
      .where(and(...conditions))
      .limit(1);
    return paymentTerm || null;
  }

  /**
   * Create payment term
   */
  async create(paymentTermData: NewPaymentTerm): Promise<PaymentTerm> {
    const [paymentTerm] = await db.insert(paymentTerms).values(paymentTermData).returning();
    return paymentTerm;
  }

  /**
   * Update payment term
   */
  async update(id: string, paymentTermData: Partial<NewPaymentTerm>): Promise<PaymentTerm> {
    const [paymentTerm] = await db
      .update(paymentTerms)
      .set({ ...paymentTermData, updatedAt: new Date() })
      .where(eq(paymentTerms.id, id))
      .returning();
    return paymentTerm;
  }

  /**
   * Soft delete payment term (set isActive to false)
   */
  async delete(id: string): Promise<void> {
    await db
      .update(paymentTerms)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(paymentTerms.id, id));
  }
}

export const paymentTermRepository = new PaymentTermRepository();

