import { Request, Response } from 'express';
import { taxRuleService } from '../services/taxRule.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';
import { CreateTaxRuleDto, UpdateTaxRuleDto, GetTaxRulesQuery } from '../types/taxRule.types';

export class TaxRuleController {
  async getAllTaxRules(req: Request, res: Response): Promise<void> {
    const rawQuery = req.query as any;
    // Clean empty string parameters
    const query: GetTaxRulesQuery = {
      taxType: rawQuery.taxType && rawQuery.taxType !== '' ? rawQuery.taxType : undefined,
      companyId: rawQuery.companyId && rawQuery.companyId !== '' ? rawQuery.companyId : undefined,
      taxCategoryId: rawQuery.taxCategoryId && rawQuery.taxCategoryId !== '' ? rawQuery.taxCategoryId : undefined,
      search: rawQuery.search && rawQuery.search !== '' ? rawQuery.search : undefined,
      page: rawQuery.page ? Number(rawQuery.page) : 1,
      limit: rawQuery.limit ? Number(rawQuery.limit) : 10,
    };
    const result = await taxRuleService.getAllTaxRules(query);
    ResponseHandler.success(res, result.data, 'Tax rules retrieved successfully', 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  }

  async getTaxRuleById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const taxRule = await taxRuleService.getTaxRuleById(id);
    ResponseHandler.success(res, taxRule, 'Tax rule retrieved successfully');
  }

  async createTaxRule(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = req.body as CreateTaxRuleDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const taxRule = await taxRuleService.createTaxRule(data, userId, ipAddress, userAgent);
    ResponseHandler.created(res, taxRule, 'Tax rule created successfully');
  }

  async updateTaxRule(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const data = req.body as UpdateTaxRuleDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const taxRule = await taxRuleService.updateTaxRule(id, data, userId, ipAddress, userAgent);
    ResponseHandler.success(res, taxRule, 'Tax rule updated successfully');
  }

  async deleteTaxRule(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await taxRuleService.deleteTaxRule(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'Tax rule deleted successfully');
  }
}

export const taxRuleController = new TaxRuleController();

