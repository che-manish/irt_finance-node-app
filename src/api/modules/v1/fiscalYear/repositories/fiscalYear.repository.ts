import { db } from '../../../../../config/database';
import { fiscalYears, fiscalYearCompanies, FiscalYear, NewFiscalYear } from '../../../../../db/schema';
import { eq, and, ilike, gte, lte, or } from 'drizzle-orm';

export class FiscalYearRepository {
  /**
   * Find all fiscal years with filters
   */
  async findAll(filters?: {
    year?: string;
    isClosed?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: FiscalYear[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [];

    if (filters?.year) {
      conditions.push(eq(fiscalYears.year, filters.year));
    }

    if (filters?.isClosed !== undefined) {
      conditions.push(eq(fiscalYears.isClosed, filters.isClosed));
    }

    if (filters?.search) {
      conditions.push(ilike(fiscalYears.year, `%${filters.search}%`));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(fiscalYears)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(fiscalYears.yearStartDate),
      db
        .select({ count: fiscalYears.id })
        .from(fiscalYears)
        .where(whereClause),
    ]);

    const total = totalResult.length;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as FiscalYear[],
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find fiscal year by ID
   */
  async findById(id: string): Promise<FiscalYear | null> {
    const [fiscalYear] = await db
      .select()
      .from(fiscalYears)
      .where(eq(fiscalYears.id, id))
      .limit(1);

    return fiscalYear || null;
  }

  /**
   * Get companies for fiscal year
   */
  async getCompanies(fiscalYearId: string): Promise<string[]> {
    const companies = await db
      .select({ companyId: fiscalYearCompanies.companyId })
      .from(fiscalYearCompanies)
      .where(eq(fiscalYearCompanies.fiscalYearId, fiscalYearId));

    return companies.map(c => c.companyId);
  }

  /**
   * Create fiscal year
   */
  async create(data: NewFiscalYear, companyIds?: string[]): Promise<FiscalYear> {
    const [fiscalYear] = await db
      .insert(fiscalYears)
      .values({
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    // Create company associations
    if (companyIds && companyIds.length > 0) {
      await db.insert(fiscalYearCompanies).values(
        companyIds.map(companyId => ({
          fiscalYearId: fiscalYear.id,
          companyId,
          createdAt: new Date(),
        }))
      );
    }

    return fiscalYear;
  }

  /**
   * Update fiscal year
   */
  async update(id: string, data: Partial<NewFiscalYear>, companyIds?: string[]): Promise<FiscalYear> {
    const [fiscalYear] = await db
      .update(fiscalYears)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(fiscalYears.id, id))
      .returning();

    // Update company associations if provided
    if (companyIds !== undefined) {
      // Delete existing associations
      await db.delete(fiscalYearCompanies).where(eq(fiscalYearCompanies.fiscalYearId, id));

      // Create new associations
      if (companyIds.length > 0) {
        await db.insert(fiscalYearCompanies).values(
          companyIds.map(companyId => ({
            fiscalYearId: id,
            companyId,
            createdAt: new Date(),
          }))
        );
      }
    }

    return fiscalYear;
  }

  /**
   * Delete fiscal year
   */
  async delete(id: string): Promise<void> {
    // Delete company associations first
    await db.delete(fiscalYearCompanies).where(eq(fiscalYearCompanies.fiscalYearId, id));
    // Delete fiscal year
    await db.delete(fiscalYears).where(eq(fiscalYears.id, id));
  }

  /**
   * Check for overlapping fiscal years
   */
  async checkOverlap(
    startDate: string,
    endDate: string,
    excludeId?: string,
    companyIds?: string[]
  ): Promise<FiscalYear[]> {
    // Find fiscal years that overlap with the given date range
    const conditions = [
      or(
        gte(fiscalYears.yearStartDate, startDate),
        lte(fiscalYears.yearEndDate, endDate),
        and(
          gte(fiscalYears.yearStartDate, startDate),
          lte(fiscalYears.yearStartDate, endDate)
        )!,
        and(
          gte(fiscalYears.yearEndDate, startDate),
          lte(fiscalYears.yearEndDate, endDate)
        )!
      )!,
    ];

    if (excludeId) {
      conditions.push(eq(fiscalYears.id, excludeId));
    }

    const overlapping = await db
      .select()
      .from(fiscalYears)
      .where(and(...conditions));

    // If companyIds provided, filter by companies
    if (companyIds && companyIds.length > 0) {
      const fiscalYearIds = overlapping.map(fy => fy.id);
      const companyAssociations = await db
        .select()
        .from(fiscalYearCompanies)
        .where(
          and(
            or(...fiscalYearIds.map(id => eq(fiscalYearCompanies.fiscalYearId, id)))!,
            or(...companyIds.map(cid => eq(fiscalYearCompanies.companyId, cid)))!
          )!
        );

      const associatedFiscalYearIds = new Set(companyAssociations.map(a => a.fiscalYearId));
      return overlapping.filter(fy => associatedFiscalYearIds.has(fy.id));
    }

    return overlapping;
  }
}

export const fiscalYearRepository = new FiscalYearRepository();

