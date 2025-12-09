import { db } from '../../../../../config/database';
import { taxRules, TaxRule, NewTaxRule } from '../../../../../db/schema';
import { eq, and, or, ilike } from 'drizzle-orm';

export class TaxRuleRepository {
  /**
   * Find all tax rules with filters
   */
  async findAll(filters?: {
    taxType?: 'Sales' | 'Purchase';
    companyId?: string;
    taxCategoryId?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: TaxRule[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [eq(taxRules.isActive, true)];

    if (filters?.taxType) {
      conditions.push(eq(taxRules.taxType, filters.taxType));
    }

    if (filters?.companyId) {
      conditions.push(eq(taxRules.companyId, filters.companyId));
    }

    if (filters?.taxCategoryId) {
      conditions.push(eq(taxRules.taxCategoryId, filters.taxCategoryId));
    }

    if (filters?.search) {
      conditions.push(
        or(
          ilike(taxRules.salesTaxTemplate, `%${filters.search}%`),
          ilike(taxRules.purchaseTaxTemplate, `%${filters.search}%`),
          ilike(taxRules.customer, `%${filters.search}%`),
          ilike(taxRules.supplier, `%${filters.search}%`)
        )!
      );
    }

    const whereClause = and(...conditions);

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(taxRules)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(taxRules.priority, taxRules.createdAt),
      db
        .select({ count: taxRules.id })
        .from(taxRules)
        .where(whereClause),
    ]);

    const total = totalResult.length;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as TaxRule[],
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find tax rule by ID
   */
  async findById(id: string): Promise<TaxRule | null> {
    const [taxRule] = await db
      .select()
      .from(taxRules)
      .where(and(eq(taxRules.id, id), eq(taxRules.isActive, true)))
      .limit(1);
    return taxRule || null;
  }

  /**
   * Find conflicting tax rules
   * Simplified version - checks for rules with same priority and overlapping filters
   */
  async findConflictingTaxRules(
    taxRuleData: Partial<NewTaxRule>,
    excludeId?: string
  ): Promise<TaxRule[]> {
    const conditions: any[] = [eq(taxRules.isActive, true)];

    if (excludeId) {
      conditions.push(eq(taxRules.id, excludeId));
    }

    // Match tax type
    if (taxRuleData.taxType) {
      conditions.push(eq(taxRules.taxType, taxRuleData.taxType));
    }

    // Match priority if provided
    if (taxRuleData.priority) {
      conditions.push(eq(taxRules.priority, taxRuleData.priority));
    }

    // Note: Full conflict detection with all filter fields would be very complex
    // This simplified version checks for same priority and tax type
    // Full implementation would require checking all filter fields match

    return db.select().from(taxRules).where(and(...conditions));
  }

  /**
   * Create tax rule
   */
  async create(taxRuleData: NewTaxRule): Promise<TaxRule> {
    const [taxRule] = await db.insert(taxRules).values(taxRuleData).returning();
    return taxRule;
  }

  /**
   * Update tax rule
   */
  async update(id: string, taxRuleData: Partial<NewTaxRule>): Promise<TaxRule> {
    const [taxRule] = await db
      .update(taxRules)
      .set({ ...taxRuleData, updatedAt: new Date() })
      .where(eq(taxRules.id, id))
      .returning();
    return taxRule;
  }

  /**
   * Soft delete tax rule (set isActive to false)
   */
  async delete(id: string): Promise<void> {
    await db
      .update(taxRules)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(taxRules.id, id));
  }
}

export const taxRuleRepository = new TaxRuleRepository();

