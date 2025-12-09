import { budgetRepository } from '../repositories/budget.repository';
import { CreateBudgetDto, UpdateBudgetDto, BudgetResponse, GetBudgetsQuery } from '../types/budget.types';
import { NotFoundError } from '../../../../../shared/utils/errors';
import { budgetValidation } from './budget.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { NewBudgetDistribution } from '../../../../../db/schema';
import { budgetBusinessLogic } from './budget.businessLogic';

export class BudgetService {
  /**
   * Get all budgets with filters
   */
  async getAllBudgets(filters?: GetBudgetsQuery): Promise<{
    data: BudgetResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await budgetRepository.findAll(filters);
    
    // Fetch distributions for each budget
    const budgetsWithDistributions = await Promise.all(
      result.data.map(async (budget) => {
        const distributions = await budgetRepository.findDistributionsByBudgetId(budget.id);
        return {
          ...budget,
          budgetAmount: budget.budgetAmount || '0',
          distributions,
        } as BudgetResponse;
      })
    );

    return {
      data: budgetsWithDistributions,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  /**
   * Get budget by ID
   */
  async getBudgetById(id: string): Promise<BudgetResponse> {
    const budget = await budgetRepository.findById(id);
    if (!budget) {
      throw new NotFoundError(`Budget ${id} not found`);
    }

    const distributions = await budgetRepository.findDistributionsByBudgetId(budget.id);

    return {
      ...budget,
      budgetAmount: budget.budgetAmount || '0',
      distributions,
    };
  }

  /**
   * Create budget
   */
  async createBudget(
    data: CreateBudgetDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<BudgetResponse> {
    // Validate budget data
    await budgetValidation.validateBudget(data);


    // Create budget
    const budget = await budgetRepository.create(
      {
        namingSeries: data.namingSeries,
        budgetAgainst: data.budgetAgainst,
        companyId: data.companyId,
        costCenterId: data.costCenterId,
        project: data.project,
        accountId: data.accountId,
        fromFiscalYearId: data.fromFiscalYearId,
        toFiscalYearId: data.toFiscalYearId,
        budgetStartDate: (data as any).budgetStartDate,
        budgetEndDate: (data as any).budgetEndDate,
        distributionFrequency: data.distributionFrequency,
        budgetAmount: String(data.budgetAmount),
        distributeEqually: data.distributeEqually ?? true,
        applicableOnMaterialRequest: data.applicableOnMaterialRequest ?? false,
        actionIfAnnualBudgetExceededOnMr: data.actionIfAnnualBudgetExceededOnMr,
        actionIfAccumulatedMonthlyBudgetExceededOnMr: data.actionIfAccumulatedMonthlyBudgetExceededOnMr,
        applicableOnPurchaseOrder: data.applicableOnPurchaseOrder ?? false,
        actionIfAnnualBudgetExceededOnPo: data.actionIfAnnualBudgetExceededOnPo,
        actionIfAccumulatedMonthlyBudgetExceededOnPo: data.actionIfAccumulatedMonthlyBudgetExceededOnPo,
        applicableOnBookingActualExpenses: data.applicableOnBookingActualExpenses ?? false,
        actionIfAnnualBudgetExceeded: data.actionIfAnnualBudgetExceeded,
        actionIfAccumulatedMonthlyBudgetExceeded: data.actionIfAccumulatedMonthlyBudgetExceeded,
        applicableOnCumulativeExpense: data.applicableOnCumulativeExpense ?? false,
        actionIfAnnualExceededOnCumulativeExpense: data.actionIfAnnualExceededOnCumulativeExpense,
        actionIfAccumulatedMonthlyExceededOnCumulativeExpense: data.actionIfAccumulatedMonthlyExceededOnCumulativeExpense,
        revisionOf: data.revisionOf,
        status: 'Draft',
        isActive: true,
        createdBy: userId,
        updatedBy: userId,
      },
      data.distributions && data.distributions.length > 0
        ? data.distributions.map((dist) => ({
            budgetId: '', // Will be set by repository
            fiscalYearId: dist.fiscalYearId || null,
            month: dist.month || null,
            quarter: dist.quarter || null,
            halfYear: dist.halfYear || null,
            budgetAmount: dist.budgetAmount ? String(dist.budgetAmount) : null,
            percentage: dist.percentage ? String(dist.percentage) : null,
          } as NewBudgetDistribution))
        : undefined
    );

    // Log activity
    if (userId) {
      await activityLogger.logCreate(
        userId,
        'Budget',
        budget.id,
        `Created Budget: ${budget.namingSeries || budget.id}`,
        { ...data }
      );
    }

    const budgetDistributions = await budgetRepository.findDistributionsByBudgetId(budget.id);

    return {
      ...budget,
      budgetAmount: budget.budgetAmount || '0',
      distributions: budgetDistributions,
    };
  }

  /**
   * Update budget
   */
  async updateBudget(
    id: string,
    data: UpdateBudgetDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<BudgetResponse> {
    // Check if budget exists
    const existing = await budgetRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Budget ${id} not found`);
    }

    // Validate budget data
    await budgetValidation.validateBudget(data, id);

    // Get previous data for activity log
    const previousData = { ...existing };

    // Prepare distributions
    const distributions: NewBudgetDistribution[] | undefined = data.distributions
      ? data.distributions.map((dist) => ({
          budgetId: id, // Will be set correctly by repository
          fiscalYearId: dist.fiscalYearId || null,
          month: dist.month || null,
          quarter: dist.quarter || null,
          halfYear: dist.halfYear || null,
          budgetAmount: dist.budgetAmount ? String(dist.budgetAmount) : null,
          percentage: dist.percentage ? String(dist.percentage) : null,
        } as NewBudgetDistribution))
      : undefined;

    // Update budget
    const budget = await budgetRepository.update(
      id,
      {
        namingSeries: data.namingSeries,
        budgetAgainst: data.budgetAgainst,
        companyId: data.companyId,
        costCenterId: data.costCenterId,
        project: data.project,
        accountId: data.accountId,
        fromFiscalYearId: data.fromFiscalYearId,
        toFiscalYearId: data.toFiscalYearId,
        budgetStartDate: (data as any).budgetStartDate,
        budgetEndDate: (data as any).budgetEndDate,
        distributionFrequency: data.distributionFrequency,
        budgetAmount: data.budgetAmount ? String(data.budgetAmount) : undefined,
        distributeEqually: data.distributeEqually,
        applicableOnMaterialRequest: data.applicableOnMaterialRequest,
        actionIfAnnualBudgetExceededOnMr: data.actionIfAnnualBudgetExceededOnMr,
        actionIfAccumulatedMonthlyBudgetExceededOnMr: data.actionIfAccumulatedMonthlyBudgetExceededOnMr,
        applicableOnPurchaseOrder: data.applicableOnPurchaseOrder,
        actionIfAnnualBudgetExceededOnPo: data.actionIfAnnualBudgetExceededOnPo,
        actionIfAccumulatedMonthlyBudgetExceededOnPo: data.actionIfAccumulatedMonthlyBudgetExceededOnPo,
        applicableOnBookingActualExpenses: data.applicableOnBookingActualExpenses,
        actionIfAnnualBudgetExceeded: data.actionIfAnnualBudgetExceeded,
        actionIfAccumulatedMonthlyBudgetExceeded: data.actionIfAccumulatedMonthlyBudgetExceeded,
        applicableOnCumulativeExpense: data.applicableOnCumulativeExpense,
        actionIfAnnualExceededOnCumulativeExpense: data.actionIfAnnualExceededOnCumulativeExpense,
        actionIfAccumulatedMonthlyExceededOnCumulativeExpense: data.actionIfAccumulatedMonthlyExceededOnCumulativeExpense,
        revisionOf: data.revisionOf,
        status: data.status,
        updatedBy: userId,
      },
      distributions
    );

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Budget',
        budget.id,
        previousData,
        budget,
        `Updated Budget: ${budget.namingSeries || budget.id}`,
        data,
        _ipAddress,
        _userAgent
      );
    }

    const budgetDistributions = await budgetRepository.findDistributionsByBudgetId(budget.id);

    return {
      ...budget,
      budgetAmount: budget.budgetAmount || '0',
      distributions: budgetDistributions,
    };
  }

  /**
   * Delete budget (soft delete)
   */
  async deleteBudget(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ id: string; namingSeries: string | null }> {
    // Check if budget exists
    const budget = await budgetRepository.findById(id);
    if (!budget) {
      throw new NotFoundError(`Budget ${id} not found`);
    }

    // Soft delete budget
    await budgetRepository.delete(id);

    // Log activity
    if (userId) {
      await activityLogger.logDelete(
        userId,
        'Budget',
        budget.id,
        `Deleted Budget: ${budget.namingSeries || budget.id}`,
        budget
      );
    }

    return {
      id: budget.id,
      namingSeries: budget.namingSeries,
    };
  }

  /**
   * Submit budget
   */
  async submitBudget(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<BudgetResponse> {
    const budget = await this.updateBudget(
      id,
      { status: 'Submitted' },
      userId,
      _ipAddress,
      _userAgent
    );

    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Budget',
        budget.id,
        { ...budget, status: 'Draft' },
        budget,
        `Submitted Budget: ${budget.namingSeries || budget.id}`,
        { status: 'Submitted' },
        _ipAddress,
        _userAgent
      );
    }

    return budget;
  }

  /**
   * Validate budget against actuals
   * Uses business logic to calculate variance
   */
  validateBudgetAgainstActuals(
    budgetAmount: number,
    actualAmount: number
  ): {
    variance: number;
    variancePercentage: number;
    isOverBudget: boolean;
  } {
    return budgetBusinessLogic.validateBudgetAgainstActuals(budgetAmount, actualAmount);
  }

  /**
   * Get budget variance
   * Uses business logic to calculate variance
   */
  getBudgetVariance(
    budgetAmount: number,
    actualAmount: number
  ): number {
    return budgetBusinessLogic.getBudgetVariance(budgetAmount, actualAmount);
  }

  /**
   * Cancel budget
   */
  async cancelBudget(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<BudgetResponse> {
    const budget = await this.updateBudget(
      id,
      { status: 'Cancelled' },
      userId,
      _ipAddress,
      _userAgent
    );

    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Budget',
        budget.id,
        { ...budget, status: 'Submitted' },
        budget,
        `Cancelled Budget: ${budget.namingSeries || budget.id}`,
        { status: 'Cancelled' },
        _ipAddress,
        _userAgent
      );
    }

    return budget;
  }
}

export const budgetService = new BudgetService();

