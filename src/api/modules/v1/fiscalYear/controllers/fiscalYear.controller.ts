import { Request, Response } from 'express';
import { fiscalYearService } from '../services/fiscalYear.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';
import { CreateFiscalYearDto, UpdateFiscalYearDto, GetFiscalYearsQuery } from '../types/fiscalYear.types';

export class FiscalYearController {
  async getAllFiscalYears(req: Request, res: Response): Promise<void> {
    const rawQuery = req.query as any;
    // Clean empty string parameters
    const query: GetFiscalYearsQuery = {
      year: rawQuery.year && rawQuery.year !== '' ? rawQuery.year : undefined,
      isClosed: rawQuery.isClosed !== undefined && rawQuery.isClosed !== ''
        ? (typeof rawQuery.isClosed === 'string' ? rawQuery.isClosed === 'true' : rawQuery.isClosed)
        : undefined,
      search: rawQuery.search && rawQuery.search !== '' ? rawQuery.search : undefined,
      page: rawQuery.page ? Number(rawQuery.page) : 1,
      limit: rawQuery.limit ? Number(rawQuery.limit) : 10,
    };
    const result = await fiscalYearService.getAllFiscalYears(query);
    ResponseHandler.success(res, result.data, 'Fiscal years retrieved successfully', 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  }

  async getFiscalYearById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const fiscalYear = await fiscalYearService.getFiscalYearById(id);
    ResponseHandler.success(res, fiscalYear, 'Fiscal year retrieved successfully');
  }

  async createFiscalYear(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = req.body as CreateFiscalYearDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const fiscalYear = await fiscalYearService.createFiscalYear(data, userId, ipAddress, userAgent);
    ResponseHandler.created(res, fiscalYear, 'Fiscal year created successfully');
  }

  async updateFiscalYear(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const data = req.body as UpdateFiscalYearDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const fiscalYear = await fiscalYearService.updateFiscalYear(id, data, userId, ipAddress, userAgent);
    ResponseHandler.success(res, fiscalYear, 'Fiscal year updated successfully');
  }

  async deleteFiscalYear(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await fiscalYearService.deleteFiscalYear(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'Fiscal year deleted successfully');
  }
}

export const fiscalYearController = new FiscalYearController();

