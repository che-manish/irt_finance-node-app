import { db } from '../../../../../config/database';
import { budgets, budgetDistributions, Budget, NewBudget, BudgetDistribution, NewBudgetDistribution } from '../../../../../db/schema';
import { eq, and, or, ilike } from 'drizzle-orm';

export class BudgetRepository {
  /**
   * Find all budgets with filters
   */
  async findAll(filters?: {
    companyId?: string;
    budgetAgainst?: 'Cost Center' | 'Project';
    costCenterId?: string;
    project?: string;
    accountId?: string;
    fromFiscalYearId?: string;
    toFiscalYearId?: string;
    status?: 'Draft' | 'Submitted' | 'Cancelled';
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: Budget[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 10;
    const offset = (page - 1) * limit;

    const conditions = [eq(budgets.isActive, true)];

    if (filters?.companyId) {
      conditions.push(eq(budgets.companyId, filters.companyId));
    }

    if (filters?.budgetAgainst) {
      conditions.push(eq(budgets.budgetAgainst, filters.budgetAgainst));
    }

    if (filters?.costCenterId) {
      conditions.push(eq(budgets.costCenterId, filters.costCenterId));
    }

    if (filters?.project) {
      conditions.push(eq(budgets.project, filters.project));
    }

    if (filters?.accountId) {
      conditions.push(eq(budgets.accountId, filters.accountId));
    }

    if (filters?.fromFiscalYearId) {
      conditions.push(eq(budgets.fromFiscalYearId, filters.fromFiscalYearId));
    }

    if (filters?.toFiscalYearId) {
      conditions.push(eq(budgets.toFiscalYearId, filters.toFiscalYearId));
    }

    if (filters?.status) {
      conditions.push(eq(budgets.status, filters.status));
    }

    if (filters?.search) {
      conditions.push(
        or(
          ilike(budgets.namingSeries || '', `%${filters.search}%`),
          ilike(budgets.revisionOf || '', `%${filters.search}%`)
        )!
      );
    }

    const whereClause = and(...conditions);

    const [data, totalResult] = await Promise.all([
      db
        .select()
        .from(budgets)
        .where(whereClause)
        .limit(limit)
        .offset(offset)
        .orderBy(budgets.createdAt),
      db
        .select({ count: budgets.id })
        .from(budgets)
        .where(whereClause),
    ]);

    const total = totalResult.length;
    const totalPages = Math.ceil(total / limit);

    return {
      data: data as Budget[],
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Find budget by ID
   */
  async findById(id: string): Promise<Budget | null> {
    const [budget] = await db
      .select()
      .from(budgets)
      .where(and(eq(budgets.id, id), eq(budgets.isActive, true)))
      .limit(1);
    return budget || null;
  }

  /**
   * Find budget distributions by budget ID
   */
  async findDistributionsByBudgetId(budgetId: string): Promise<BudgetDistribution[]> {
    return db
      .select()
      .from(budgetDistributions)
      .where(eq(budgetDistributions.budgetId, budgetId));
  }

  /**
   * Check for duplicate budget
   */
  async checkDuplicate(data: {
    companyId: string;
    budgetAgainst: 'Cost Center' | 'Project';
    costCenterId?: string;
    project?: string;
    accountId: string;
    fromFiscalYearId: string;
    toFiscalYearId: string;
    excludeId?: string;
  }): Promise<Budget | null> {
    const conditions = [
      eq(budgets.companyId, data.companyId),
      eq(budgets.budgetAgainst, data.budgetAgainst),
      eq(budgets.accountId, data.accountId),
      eq(budgets.fromFiscalYearId, data.fromFiscalYearId),
      eq(budgets.toFiscalYearId, data.toFiscalYearId),
      eq(budgets.isActive, true),
    ];

    if (data.budgetAgainst === 'Cost Center' && data.costCenterId) {
      conditions.push(eq(budgets.costCenterId, data.costCenterId));
    } else if (data.budgetAgainst === 'Project' && data.project) {
      conditions.push(eq(budgets.project, data.project));
    }

    if (data.excludeId) {
      conditions.push(eq(budgets.id, data.excludeId));
    }

    const [budget] = await db
      .select()
      .from(budgets)
      .where(and(...conditions))
      .limit(1);

    return budget || null;
  }

  /**
   * Create budget with distributions
   */
  async create(budgetData: NewBudget, distributions?: NewBudgetDistribution[]): Promise<Budget> {
    return await db.transaction(async (tx) => {
      const [budget] = await tx
        .insert(budgets)
        .values(budgetData)
        .returning();

      if (distributions && distributions.length > 0) {
        const distributionsToInsert = distributions.map((dist) => ({
          ...dist,
          budgetId: budget.id,
        })) as NewBudgetDistribution[];
        await tx.insert(budgetDistributions).values(distributionsToInsert);
      }

      return budget;
    });
  }

  /**
   * Update budget with distributions
   */
  async update(
    id: string,
    budgetData: Partial<NewBudget>,
    distributions?: NewBudgetDistribution[]
  ): Promise<Budget> {
    return await db.transaction(async (tx) => {
      const [budget] = await tx
        .update(budgets)
        .set({ ...budgetData, updatedAt: new Date() })
        .where(eq(budgets.id, id))
        .returning();

      if (distributions !== undefined) {
        // Delete existing distributions
        await tx.delete(budgetDistributions).where(eq(budgetDistributions.budgetId, id));

        // Insert new distributions
        if (distributions.length > 0) {
          const distributionsToInsert = distributions.map((dist) => ({
            ...dist,
            budgetId: id,
          })) as NewBudgetDistribution[];
          await tx.insert(budgetDistributions).values(distributionsToInsert);
        }
      }

      return budget;
    });
  }

  /**
   * Soft delete budget (set isActive to false)
   */
  async delete(id: string): Promise<void> {
    await db
      .update(budgets)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(budgets.id, id));
  }
}

export const budgetRepository = new BudgetRepository();

