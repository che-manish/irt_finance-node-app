import { db } from '../../../../../config/database';
import { costCenters, CostCenter, NewCostCenter } from '../../../../../db/schema';
import { eq, and, ilike } from 'drizzle-orm';

export class CostCenterRepository {
  /**
   * Find all cost centers with filters
   */
  async findAll(filters?: {
    companyId?: string;
    parentCostCenterId?: string;
    isGroup?: boolean;
    isActive?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: CostCenter[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [];

    if (filters?.companyId) {
      conditions.push(eq(costCenters.companyId, filters.companyId));
    }

    if (filters?.parentCostCenterId) {
      conditions.push(eq(costCenters.parentCostCenterId, filters.parentCostCenterId));
    } else if (filters?.parentCostCenterId === null) {
      conditions.push(eq(costCenters.parentCostCenterId, null as any));
    }

    if (filters?.isGroup !== undefined) {
      conditions.push(eq(costCenters.isGroup, filters.isGroup));
    }

    // Default to showing only active cost centers (isActive=true) unless explicitly requested
    if (filters?.isActive !== undefined) {
      conditions.push(eq(costCenters.isActive, filters.isActive));
    } else {
      // By default, only show active cost centers
      conditions.push(eq(costCenters.isActive, true));
    }

    if (filters?.search) {
      conditions.push(ilike(costCenters.name, `%${filters.search}%`));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(costCenters)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(costCenters.name),
      db
        .select({ count: costCenters.id })
        .from(costCenters)
        .where(whereClause),
    ]);

    const total = totalResult.length;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as CostCenter[],
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find cost center by ID (only active by default)
   */
  async findById(id: string, includeInactive: boolean = false): Promise<CostCenter | null> {
    const conditions = [eq(costCenters.id, id)];
    
    if (!includeInactive) {
      conditions.push(eq(costCenters.isActive, true));
    }
    
    const [costCenter] = await db
      .select()
      .from(costCenters)
      .where(and(...conditions))
      .limit(1);

    return costCenter || null;
  }

  /**
   * Find cost centers by parent (only active by default)
   */
  async findByParentId(parentId: string, includeInactive: boolean = false): Promise<CostCenter[]> {
    const conditions = [eq(costCenters.parentCostCenterId, parentId)];
    
    if (!includeInactive) {
      conditions.push(eq(costCenters.isActive, true));
    }
    
    return db
      .select()
      .from(costCenters)
      .where(and(...conditions))
      .orderBy(costCenters.name);
  }

  /**
   * Find cost centers by company (only active by default)
   */
  async findByCompanyId(companyId: string, includeInactive: boolean = false): Promise<CostCenter[]> {
    const conditions = [eq(costCenters.companyId, companyId)];
    
    if (!includeInactive) {
      conditions.push(eq(costCenters.isActive, true));
    }
    
    return db
      .select()
      .from(costCenters)
      .where(and(...conditions))
      .orderBy(costCenters.name);
  }

  /**
   * Create cost center
   */
  async create(data: NewCostCenter): Promise<CostCenter> {
    const [costCenter] = await db
      .insert(costCenters)
      .values({
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return costCenter;
  }

  /**
   * Update cost center
   */
  async update(id: string, data: Partial<NewCostCenter>): Promise<CostCenter> {
    const [costCenter] = await db
      .update(costCenters)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(costCenters.id, id))
      .returning();

    return costCenter;
  }

  /**
   * Delete cost center (soft delete - set isActive=false)
   */
  async delete(id: string): Promise<void> {
    await db
      .update(costCenters)
      .set({
        isActive: false,
        updatedAt: new Date(),
      })
      .where(eq(costCenters.id, id));
  }

  /**
   * Check if cost center has GL entries
   */
  async hasGLEntries(costCenterId: string): Promise<boolean> {
    const { glEntries } = await import('../../../../../db/schema');
    const result = await db
      .select()
      .from(glEntries)
      .where(eq(glEntries.costCenterId, costCenterId))
      .limit(1);

    return result.length > 0;
  }
}

export const costCenterRepository = new CostCenterRepository();

