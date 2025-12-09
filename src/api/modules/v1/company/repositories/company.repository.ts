import { db } from '../../../../../config/database';
import { companies, Company, NewCompany } from '../../../../../db/schema';
import { eq, and, or, ilike } from 'drizzle-orm';

export class CompanyRepository {
  /**
   * Find all companies with filters
   */
  async findAll(filters?: {
    isGroup?: boolean;
    parentCompany?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: Company[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [];

    if (filters?.isGroup !== undefined) {
      conditions.push(eq(companies.isGroup, filters.isGroup));
    }

    if (filters?.parentCompany) {
      conditions.push(eq(companies.parentCompany, filters.parentCompany));
    } else if (filters?.parentCompany === null) {
      // Get root companies (no parent)
      conditions.push(eq(companies.parentCompany, null as any));
    }

    if (filters?.search) {
      conditions.push(
        or(
          ilike(companies.name, `%${filters.search}%`),
          ilike(companies.companyName || '', `%${filters.search}%`),
          ilike(companies.abbr || '', `%${filters.search}%`)
        )!
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(companies)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(companies.name),
      db
        .select({ count: companies.id })
        .from(companies)
        .where(whereClause),
    ]);

    const total = totalResult.length;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as Company[],
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find company by ID
   */
  async findById(id: string): Promise<Company | null> {
    const [company] = await db
      .select()
      .from(companies)
      .where(eq(companies.id, id))
      .limit(1);

    return company || null;
  }

  /**
   * Find companies by parent
   */
  async findByParentId(parentId: string): Promise<Company[]> {
    return db
      .select()
      .from(companies)
      .where(eq(companies.parentCompany, parentId))
      .orderBy(companies.name);
  }

  /**
   * Create company
   */
  async create(data: NewCompany): Promise<Company> {
    const [company] = await db
      .insert(companies)
      .values({
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return company;
  }

  /**
   * Update company
   */
  async update(id: string, data: Partial<NewCompany>): Promise<Company> {
    const [company] = await db
      .update(companies)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(companies.id, id))
      .returning();

    return company;
  }

  /**
   * Delete company (soft delete - set disabled if we add that field, or hard delete)
   */
  async delete(id: string): Promise<void> {
    await db.delete(companies).where(eq(companies.id, id));
  }

  /**
   * Check if company name exists
   */
  async nameExists(name: string, excludeId?: string): Promise<boolean> {
    const conditions = [eq(companies.name, name)];

    if (excludeId) {
      // Note: Drizzle doesn't support != directly, we'll filter in code
    }

    const result = await db
      .select()
      .from(companies)
      .where(and(...conditions))
      .limit(1);

    if (excludeId) {
      return result.some(c => c.id !== excludeId);
    }

    return result.length > 0;
  }

  /**
   * Check if company abbreviation exists
   */
  async abbrExists(abbr: string, excludeId?: string): Promise<boolean> {
    if (!abbr) return false;

    const conditions = [eq(companies.abbr, abbr)];

    const result = await db
      .select()
      .from(companies)
      .where(and(...conditions))
      .limit(1);

    if (excludeId) {
      return result.some(c => c.id !== excludeId);
    }

    return result.length > 0;
  }
}

export const companyRepository = new CompanyRepository();

