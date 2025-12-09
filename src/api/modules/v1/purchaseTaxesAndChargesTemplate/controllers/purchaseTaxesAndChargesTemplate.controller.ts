import { Request, Response } from 'express';
import { purchaseTaxesAndChargesTemplateService } from '../services/purchaseTaxesAndChargesTemplate.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';
import {
  CreatePurchaseTaxesAndChargesTemplateDto,
  UpdatePurchaseTaxesAndChargesTemplateDto,
  GetPurchaseTaxesAndChargesTemplatesQuery,
} from '../types/purchaseTaxesAndChargesTemplate.types';

export class PurchaseTaxesAndChargesTemplateController {
  async getAllPurchaseTaxesAndChargesTemplates(req: Request, res: Response): Promise<void> {
    const rawQuery = req.query as any;
    // Clean empty string parameters
    const query: GetPurchaseTaxesAndChargesTemplatesQuery = {
      companyId: rawQuery.companyId && rawQuery.companyId !== '' ? rawQuery.companyId : undefined,
      taxCategoryId: rawQuery.taxCategoryId && rawQuery.taxCategoryId !== '' ? rawQuery.taxCategoryId : undefined,
      isDefault: rawQuery.isDefault !== undefined ? rawQuery.isDefault === 'true' : undefined,
      page: rawQuery.page ? Number(rawQuery.page) : 1,
      limit: rawQuery.limit ? Number(rawQuery.limit) : 10,
    };
    const result = await purchaseTaxesAndChargesTemplateService.getAllPurchaseTaxesAndChargesTemplates(query);
    ResponseHandler.success(res, result.data, 'Purchase taxes and charges templates retrieved successfully', 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  }

  async getPurchaseTaxesAndChargesTemplateById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const template = await purchaseTaxesAndChargesTemplateService.getPurchaseTaxesAndChargesTemplateById(id);
    ResponseHandler.success(res, template, 'Purchase taxes and charges template retrieved successfully');
  }

  async createPurchaseTaxesAndChargesTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = req.body as CreatePurchaseTaxesAndChargesTemplateDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const template = await purchaseTaxesAndChargesTemplateService.createPurchaseTaxesAndChargesTemplate(data, userId, ipAddress, userAgent);
    ResponseHandler.created(res, template, 'Purchase taxes and charges template created successfully');
  }

  async updatePurchaseTaxesAndChargesTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const data = req.body as UpdatePurchaseTaxesAndChargesTemplateDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const template = await purchaseTaxesAndChargesTemplateService.updatePurchaseTaxesAndChargesTemplate(id, data, userId, ipAddress, userAgent);
    ResponseHandler.success(res, template, 'Purchase taxes and charges template updated successfully');
  }

  async deletePurchaseTaxesAndChargesTemplate(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await purchaseTaxesAndChargesTemplateService.deletePurchaseTaxesAndChargesTemplate(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'Purchase taxes and charges template deleted successfully');
  }
}

export const purchaseTaxesAndChargesTemplateController = new PurchaseTaxesAndChargesTemplateController();

