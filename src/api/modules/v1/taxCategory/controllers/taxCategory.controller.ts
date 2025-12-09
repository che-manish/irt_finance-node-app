import { Request, Response } from 'express';
import { taxCategoryService } from '../services/taxCategory.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';
import { CreateTaxCategoryDto, UpdateTaxCategoryDto, GetTaxCategoriesQuery } from '../types/taxCategory.types';

export class TaxCategoryController {
  async getAllTaxCategories(req: Request, res: Response): Promise<void> {
    const rawQuery = req.query as any;
    // Clean empty string parameters
    const query: GetTaxCategoriesQuery = {
      search: rawQuery.search && rawQuery.search !== '' ? rawQuery.search : undefined,
      page: rawQuery.page ? Number(rawQuery.page) : 1,
      limit: rawQuery.limit ? Number(rawQuery.limit) : 10,
    };
    const result = await taxCategoryService.getAllTaxCategories(query);
    ResponseHandler.success(res, result.data, 'Tax categories retrieved successfully', 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  }

  async getTaxCategoryById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const taxCategory = await taxCategoryService.getTaxCategoryById(id);
    ResponseHandler.success(res, taxCategory, 'Tax category retrieved successfully');
  }

  async createTaxCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = req.body as CreateTaxCategoryDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const taxCategory = await taxCategoryService.createTaxCategory(data, userId, ipAddress, userAgent);
    ResponseHandler.created(res, taxCategory, 'Tax category created successfully');
  }

  async updateTaxCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const data = req.body as UpdateTaxCategoryDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const taxCategory = await taxCategoryService.updateTaxCategory(id, data, userId, ipAddress, userAgent);
    ResponseHandler.success(res, taxCategory, 'Tax category updated successfully');
  }

  async deleteTaxCategory(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await taxCategoryService.deleteTaxCategory(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'Tax category deleted successfully');
  }
}

export const taxCategoryController = new TaxCategoryController();

