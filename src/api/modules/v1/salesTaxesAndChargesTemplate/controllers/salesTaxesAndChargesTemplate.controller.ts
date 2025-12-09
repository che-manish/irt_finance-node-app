import { Request, Response } from 'express';
import { salesTaxesAndChargesTemplateService } from '../services/salesTaxesAndChargesTemplate.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';
import {
  CreateSalesTaxesAndChargesTemplateDto,
  UpdateSalesTaxesAndChargesTemplateDto,
  GetSalesTaxesAndChargesTemplatesQuery,
} from '../types/salesTaxesAndChargesTemplate.types';

export class SalesTaxesAndChargesTemplateController {
  async getAllSalesTaxesAndChargesTemplates(req: Request, res: Response): Promise<void> {
    const rawQuery = req.query as any;
    // Clean empty string parameters
    const query: GetSalesTaxesAndChargesTemplatesQuery = {
      companyId: rawQuery.companyId && rawQuery.companyId !== '' ? rawQuery.companyId : undefined,
      taxCategoryId: rawQuery.taxCategoryId && rawQuery.taxCategoryId !== '' ? rawQuery.taxCategoryId : undefined,
      isDefault: rawQuery.isDefault !== undefined ? rawQuery.isDefault === 'true' : undefined,
      page: rawQuery.page ? Number(rawQuery.page) : 1,
      limit: rawQuery.limit ? Number(rawQuery.limit) : 10,
    };
    const result = await salesTaxesAndChargesTemplateService.getAllSalesTaxesAndChargesTemplates(query);
    ResponseHandler.success(res, result.data, 'Sales taxes and charges templates retrieved successfully', 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  }

  async getSalesTaxesAndChargesTemplateById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const template = await salesTaxesAndChargesTemplateService.getSalesTaxesAndChargesTemplateById(id);
    ResponseHandler.success(res, template, 'Sales taxes and charges template retrieved successfully');
  }

  async createSalesTaxesAndChargesTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = req.body as CreateSalesTaxesAndChargesTemplateDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const template = await salesTaxesAndChargesTemplateService.createSalesTaxesAndChargesTemplate(data, userId, ipAddress, userAgent);
    ResponseHandler.created(res, template, 'Sales taxes and charges template created successfully');
  }

  async updateSalesTaxesAndChargesTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const data = req.body as UpdateSalesTaxesAndChargesTemplateDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const template = await salesTaxesAndChargesTemplateService.updateSalesTaxesAndChargesTemplate(id, data, userId, ipAddress, userAgent);
    ResponseHandler.success(res, template, 'Sales taxes and charges template updated successfully');
  }

  async deleteSalesTaxesAndChargesTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await salesTaxesAndChargesTemplateService.deleteSalesTaxesAndChargesTemplate(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'Sales taxes and charges template deleted successfully');
  }
}

export const salesTaxesAndChargesTemplateController = new SalesTaxesAndChargesTemplateController();

