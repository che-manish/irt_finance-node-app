import { db } from '../../../../../config/database';
import { taxCategories, TaxCategory, NewTaxCategory } from '../../../../../db/schema';
import { eq, and, ilike } from 'drizzle-orm';

export class TaxCategoryRepository {
  /**
   * Find all tax categories with filters
   */
  async findAll(filters?: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: TaxCategory[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [eq(taxCategories.isActive, true)];

    if (filters?.search) {
      conditions.push(ilike(taxCategories.title, `%${filters.search}%`));
    }

    const whereClause = and(...conditions);

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(taxCategories)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(taxCategories.title),
      db
        .select({ count: taxCategories.id })
        .from(taxCategories)
        .where(whereClause),
    ]);

    const total = totalResult.length;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as TaxCategory[],
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find tax category by ID
   */
  async findById(id: string): Promise<TaxCategory | null> {
    const [taxCategory] = await db
      .select()
      .from(taxCategories)
      .where(and(eq(taxCategories.id, id), eq(taxCategories.isActive, true)))
      .limit(1);
    return taxCategory || null;
  }

  /**
   * Find tax category by title
   */
  async findByTitle(title: string, excludeId?: string): Promise<TaxCategory | null> {
    const conditions = [eq(taxCategories.title, title), eq(taxCategories.isActive, true)];
    if (excludeId) {
      conditions.push(eq(taxCategories.id, excludeId));
    }
    const [taxCategory] = await db
      .select()
      .from(taxCategories)
      .where(and(...conditions))
      .limit(1);
    return taxCategory || null;
  }

  /**
   * Create tax category
   */
  async create(taxCategoryData: NewTaxCategory): Promise<TaxCategory> {
    const [taxCategory] = await db.insert(taxCategories).values(taxCategoryData).returning();
    return taxCategory;
  }

  /**
   * Update tax category
   */
  async update(id: string, taxCategoryData: Partial<NewTaxCategory>): Promise<TaxCategory> {
    const [taxCategory] = await db
      .update(taxCategories)
      .set({ ...taxCategoryData, updatedAt: new Date() })
      .where(eq(taxCategories.id, id))
      .returning();
    return taxCategory;
  }

  /**
   * Soft delete tax category (set isActive to false)
   */
  async delete(id: string): Promise<void> {
    await db
      .update(taxCategories)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(taxCategories.id, id));
  }
}

export const taxCategoryRepository = new TaxCategoryRepository();

