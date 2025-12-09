import { db } from '../../../../../config/database';
import { financeBooks, FinanceBook, NewFinanceBook } from '../../../../../db/schema';
import { eq, and, ilike } from 'drizzle-orm';

export class FinanceBookRepository {
  /**
   * Find all finance books with filters
   */
  async findAll(filters?: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: FinanceBook[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [eq(financeBooks.isActive, true)];

    if (filters?.search) {
      conditions.push(ilike(financeBooks.financeBookName, `%${filters.search}%`));
    }

    const whereClause = and(...conditions);

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(financeBooks)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(financeBooks.financeBookName),
      db
        .select({ count: financeBooks.id })
        .from(financeBooks)
        .where(whereClause),
    ]);

    const total = totalResult.length;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as FinanceBook[],
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find finance book by ID
   */
  async findById(id: string): Promise<FinanceBook | null> {
    const [financeBook] = await db
      .select()
      .from(financeBooks)
      .where(and(eq(financeBooks.id, id), eq(financeBooks.isActive, true)))
      .limit(1);
    return financeBook || null;
  }

  /**
   * Find finance book by name
   */
  async findByName(financeBookName: string, excludeId?: string): Promise<FinanceBook | null> {
    const conditions = [eq(financeBooks.financeBookName, financeBookName), eq(financeBooks.isActive, true)];
    if (excludeId) {
      conditions.push(eq(financeBooks.id, excludeId));
    }
    const [financeBook] = await db
      .select()
      .from(financeBooks)
      .where(and(...conditions))
      .limit(1);
    return financeBook || null;
  }

  /**
   * Create finance book
   */
  async create(financeBookData: NewFinanceBook): Promise<FinanceBook> {
    const [financeBook] = await db.insert(financeBooks).values(financeBookData).returning();
    return financeBook;
  }

  /**
   * Update finance book
   */
  async update(id: string, financeBookData: Partial<NewFinanceBook>): Promise<FinanceBook> {
    const [financeBook] = await db
      .update(financeBooks)
      .set({ ...financeBookData, updatedAt: new Date() })
      .where(eq(financeBooks.id, id))
      .returning();
    return financeBook;
  }

  /**
   * Soft delete finance book (set isActive to false)
   */
  async delete(id: string): Promise<void> {
    await db
      .update(financeBooks)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(financeBooks.id, id));
  }
}

export const financeBookRepository = new FinanceBookRepository();

