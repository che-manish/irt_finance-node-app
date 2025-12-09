import { Request, Response } from 'express';
import { budgetService } from '../services/budget.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';
import { CreateBudgetDto, UpdateBudgetDto, GetBudgetsQuery } from '../types/budget.types';

export class BudgetController {
  async getAllBudgets(req: Request, res: Response): Promise<void> {
    const rawQuery = req.query as any;
    // Clean empty string parameters
    const query: GetBudgetsQuery = {
      companyId: rawQuery.companyId && rawQuery.companyId !== '' ? rawQuery.companyId : undefined,
      budgetAgainst: rawQuery.budgetAgainst && rawQuery.budgetAgainst !== '' ? rawQuery.budgetAgainst : undefined,
      costCenterId: rawQuery.costCenterId && rawQuery.costCenterId !== '' ? rawQuery.costCenterId : undefined,
      project: rawQuery.project && rawQuery.project !== '' ? rawQuery.project : undefined,
      accountId: rawQuery.accountId && rawQuery.accountId !== '' ? rawQuery.accountId : undefined,
      fromFiscalYearId: rawQuery.fromFiscalYearId && rawQuery.fromFiscalYearId !== '' ? rawQuery.fromFiscalYearId : undefined,
      toFiscalYearId: rawQuery.toFiscalYearId && rawQuery.toFiscalYearId !== '' ? rawQuery.toFiscalYearId : undefined,
      status: rawQuery.status && rawQuery.status !== '' ? rawQuery.status : undefined,
      search: rawQuery.search && rawQuery.search !== '' ? rawQuery.search : undefined,
      page: rawQuery.page ? Number(rawQuery.page) : 1,
      limit: rawQuery.limit ? Number(rawQuery.limit) : 10,
    };
    const result = await budgetService.getAllBudgets(query);
    ResponseHandler.success(res, result.data, 'Budgets retrieved successfully', 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  }

  async getBudgetById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const budget = await budgetService.getBudgetById(id);
    ResponseHandler.success(res, budget, 'Budget retrieved successfully');
  }

  async createBudget(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = req.body as CreateBudgetDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const budget = await budgetService.createBudget(data, userId, ipAddress, userAgent);
    ResponseHandler.created(res, budget, 'Budget created successfully');
  }

  async updateBudget(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const data = req.body as UpdateBudgetDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const budget = await budgetService.updateBudget(id, data, userId, ipAddress, userAgent);
    ResponseHandler.success(res, budget, 'Budget updated successfully');
  }

  async deleteBudget(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await budgetService.deleteBudget(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'Budget deleted successfully');
  }

  async submitBudget(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const budget = await budgetService.submitBudget(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, budget, 'Budget submitted successfully');
  }

  async cancelBudget(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const budget = await budgetService.cancelBudget(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, budget, 'Budget cancelled successfully');
  }
}

export const budgetController = new BudgetController();

