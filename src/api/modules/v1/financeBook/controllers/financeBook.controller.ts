import { Request, Response } from 'express';
import { financeBookService } from '../services/financeBook.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';
import { CreateFinanceBookDto, UpdateFinanceBookDto, GetFinanceBooksQuery } from '../types/financeBook.types';

export class FinanceBookController {
  async getAllFinanceBooks(req: Request, res: Response): Promise<void> {
    const rawQuery = req.query as any;
    // Clean empty string parameters
    const query: GetFinanceBooksQuery = {
      search: rawQuery.search && rawQuery.search !== '' ? rawQuery.search : undefined,
      page: rawQuery.page ? Number(rawQuery.page) : 1,
      limit: rawQuery.limit ? Number(rawQuery.limit) : 10,
    };
    const result = await financeBookService.getAllFinanceBooks(query);
    ResponseHandler.success(res, result.data, 'Finance books retrieved successfully', 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  }

  async getFinanceBookById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const financeBook = await financeBookService.getFinanceBookById(id);
    ResponseHandler.success(res, financeBook, 'Finance book retrieved successfully');
  }

  async createFinanceBook(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = req.body as CreateFinanceBookDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const financeBook = await financeBookService.createFinanceBook(data, userId, ipAddress, userAgent);
    ResponseHandler.created(res, financeBook, 'Finance book created successfully');
  }

  async updateFinanceBook(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const data = req.body as UpdateFinanceBookDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const financeBook = await financeBookService.updateFinanceBook(id, data, userId, ipAddress, userAgent);
    ResponseHandler.success(res, financeBook, 'Finance book updated successfully');
  }

  async deleteFinanceBook(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await financeBookService.deleteFinanceBook(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'Finance book deleted successfully');
  }
}

export const financeBookController = new FinanceBookController();

