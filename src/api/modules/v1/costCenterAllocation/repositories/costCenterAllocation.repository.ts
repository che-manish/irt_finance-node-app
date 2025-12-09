import { db } from '../../../../../config/database';
import {
  costCenterAllocations,
  costCenterAllocationPercentages,
  CostCenterAllocation,
  NewCostCenterAllocation,
  NewCostCenterAllocationPercentage,
} from '../../../../../db/schema';
import { eq, and, gte, lte } from 'drizzle-orm';

export class CostCenterAllocationRepository {
  /**
   * Find all cost center allocations with filters
   */
  async findAll(filters?: {
    companyId?: string;
    mainCostCenterId?: string;
    status?: 'Draft' | 'Submitted' | 'Cancelled';
    fromDate?: string;
    toDate?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: CostCenterAllocation[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [eq(costCenterAllocations.isActive, true)];

    if (filters?.companyId) {
      conditions.push(eq(costCenterAllocations.companyId, filters.companyId));
    }

    if (filters?.mainCostCenterId) {
      conditions.push(eq(costCenterAllocations.mainCostCenterId, filters.mainCostCenterId));
    }

    if (filters?.status) {
      conditions.push(eq(costCenterAllocations.status, filters.status));
    }

    if (filters?.fromDate) {
      conditions.push(gte(costCenterAllocations.validFrom, filters.fromDate));
    }

    if (filters?.toDate) {
      conditions.push(lte(costCenterAllocations.validFrom, filters.toDate));
    }

    const whereClause = and(...conditions);

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(costCenterAllocations)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(costCenterAllocations.validFrom, costCenterAllocations.createdAt),
      db
        .select({ count: costCenterAllocations.id })
        .from(costCenterAllocations)
        .where(whereClause),
    ]);

    const total = totalResult.length;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as CostCenterAllocation[],
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find cost center allocation by ID
   */
  async findById(id: string): Promise<CostCenterAllocation | null> {
    const [allocation] = await db
      .select()
      .from(costCenterAllocations)
      .where(and(eq(costCenterAllocations.id, id), eq(costCenterAllocations.isActive, true)))
      .limit(1);
    return allocation || null;
  }

  /**
   * Find allocation percentages by allocation ID
   */
  async findPercentagesByAllocationId(allocationId: string) {
    return db
      .select()
      .from(costCenterAllocationPercentages)
      .where(eq(costCenterAllocationPercentages.costCenterAllocationId, allocationId));
  }

  /**
   * Find last GL entry date for a cost center
   */
  async findLastGLEntryDate(costCenterId: string): Promise<string | null> {
    const { glEntries } = await import('../../../../../db/schema/ledger/glEntry');
    const { desc } = await import('drizzle-orm');
    const [entry] = await db
      .select({ postingDate: glEntries.postingDate })
      .from(glEntries)
      .where(and(eq(glEntries.costCenterId, costCenterId), eq(glEntries.isCancelled, false)))
      .orderBy(desc(glEntries.postingDate))
      .limit(1);
    return entry?.postingDate || null;
  }

  /**
   * Find future allocations for a main cost center
   */
  async findFutureAllocations(mainCostCenterId: string, validFrom: string, excludeId?: string): Promise<CostCenterAllocation[]> {
    const conditions = [
      eq(costCenterAllocations.mainCostCenterId, mainCostCenterId),
      eq(costCenterAllocations.status, 'Submitted'),
      gte(costCenterAllocations.validFrom, validFrom),
      eq(costCenterAllocations.isActive, true),
    ];

    if (excludeId) {
      conditions.push(eq(costCenterAllocations.id, excludeId));
    }

    return db
      .select()
      .from(costCenterAllocations)
      .where(and(...conditions))
      .orderBy(costCenterAllocations.validFrom);
  }

  /**
   * Check if cost center is used as child in any allocation
   */
  async findParentAllocationForCostCenter(costCenterId: string): Promise<string | null> {
    const [percentage] = await db
      .select({ parentId: costCenterAllocationPercentages.costCenterAllocationId })
      .from(costCenterAllocationPercentages)
      .innerJoin(
        costCenterAllocations,
        eq(costCenterAllocations.id, costCenterAllocationPercentages.costCenterAllocationId)
      )
      .where(
        and(
          eq(costCenterAllocationPercentages.costCenterId, costCenterId),
          eq(costCenterAllocations.status, 'Submitted'),
          eq(costCenterAllocations.isActive, true)
        )
      )
      .limit(1);
    return percentage?.parentId || null;
  }

  /**
   * Check if cost center is used as main cost center in any submitted allocation
   */
  async findMainCostCentersInAllocations(excludeId?: string): Promise<string[]> {
    const conditions = [
      eq(costCenterAllocations.status, 'Submitted'),
      eq(costCenterAllocations.isActive, true),
    ];

    if (excludeId) {
      conditions.push(eq(costCenterAllocations.id, excludeId));
    }

    const allocations = await db
      .select({ mainCostCenterId: costCenterAllocations.mainCostCenterId })
      .from(costCenterAllocations)
      .where(and(...conditions));

    return allocations.map((a) => a.mainCostCenterId);
  }

  /**
   * Create cost center allocation with percentages
   */
  async create(
    allocationData: NewCostCenterAllocation,
    percentages?: NewCostCenterAllocationPercentage[]
  ): Promise<CostCenterAllocation> {
    return await db.transaction(async (tx) => {
      const [allocation] = await tx.insert(costCenterAllocations).values(allocationData).returning();

      if (percentages && percentages.length > 0) {
        const percentagesToInsert = percentages.map((p) => ({
          ...p,
          costCenterAllocationId: allocation.id,
        })) as NewCostCenterAllocationPercentage[];
        await tx.insert(costCenterAllocationPercentages).values(percentagesToInsert);
      }

      return allocation;
    });
  }

  /**
   * Update cost center allocation with percentages
   */
  async update(
    id: string,
    allocationData: Partial<NewCostCenterAllocation>,
    percentages?: NewCostCenterAllocationPercentage[]
  ): Promise<CostCenterAllocation> {
    return await db.transaction(async (tx) => {
      const [allocation] = await tx
        .update(costCenterAllocations)
        .set({ ...allocationData, updatedAt: new Date() })
        .where(eq(costCenterAllocations.id, id))
        .returning();

      if (percentages !== undefined) {
        // Delete existing percentages
        await tx.delete(costCenterAllocationPercentages).where(eq(costCenterAllocationPercentages.costCenterAllocationId, id));

        // Insert new percentages
        if (percentages.length > 0) {
          const percentagesToInsert = percentages.map((p) => ({
            ...p,
            costCenterAllocationId: id,
          })) as NewCostCenterAllocationPercentage[];
          await tx.insert(costCenterAllocationPercentages).values(percentagesToInsert);
        }
      }

      return allocation;
    });
  }

  /**
   * Update status (submit/cancel)
   */
  async updateStatus(id: string, status: 'Draft' | 'Submitted' | 'Cancelled'): Promise<CostCenterAllocation> {
    const [allocation] = await db
      .update(costCenterAllocations)
      .set({ status, updatedAt: new Date() })
      .where(eq(costCenterAllocations.id, id))
      .returning();
    return allocation;
  }

  /**
   * Soft delete cost center allocation (set isActive to false)
   */
  async delete(id: string): Promise<void> {
    await db
      .update(costCenterAllocations)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(costCenterAllocations.id, id));
  }
}

export const costCenterAllocationRepository = new CostCenterAllocationRepository();

