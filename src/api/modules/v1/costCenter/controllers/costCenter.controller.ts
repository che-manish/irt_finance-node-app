import { Request, Response } from 'express';
import { costCenterService } from '../services/costCenter.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';
import { CreateCostCenterDto, UpdateCostCenterDto, GetCostCentersQuery } from '../types/costCenter.types';

export class CostCenterController {
  async getAllCostCenters(req: Request, res: Response): Promise<void> {
    const rawQuery = req.query as any;
    // Clean empty string parameters
    const query: GetCostCentersQuery = {
      companyId: rawQuery.companyId && rawQuery.companyId !== '' ? rawQuery.companyId : undefined,
      parentCostCenterId: rawQuery.parentCostCenterId && rawQuery.parentCostCenterId !== '' ? rawQuery.parentCostCenterId : undefined,
      isGroup: rawQuery.isGroup !== undefined && rawQuery.isGroup !== ''
        ? (typeof rawQuery.isGroup === 'string' ? rawQuery.isGroup === 'true' : rawQuery.isGroup)
        : undefined,
      isActive: rawQuery.isActive !== undefined && rawQuery.isActive !== ''
        ? (typeof rawQuery.isActive === 'string' ? rawQuery.isActive === 'true' : rawQuery.isActive)
        : undefined,
      search: rawQuery.search && rawQuery.search !== '' ? rawQuery.search : undefined,
      page: rawQuery.page ? Number(rawQuery.page) : 1,
      limit: rawQuery.limit ? Number(rawQuery.limit) : 10,
    };
    const result = await costCenterService.getAllCostCenters(query);
    ResponseHandler.success(res, result.data, 'Cost centers retrieved successfully', 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  }

  async getCostCenterById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const costCenter = await costCenterService.getCostCenterById(id);
    ResponseHandler.success(res, costCenter, 'Cost center retrieved successfully');
  }

  async createCostCenter(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = req.body as CreateCostCenterDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const costCenter = await costCenterService.createCostCenter(data, userId, ipAddress, userAgent);
    ResponseHandler.created(res, costCenter, 'Cost center created successfully');
  }

  async updateCostCenter(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const data = req.body as UpdateCostCenterDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const costCenter = await costCenterService.updateCostCenter(id, data, userId, ipAddress, userAgent);
    ResponseHandler.success(res, costCenter, 'Cost center updated successfully');
  }

  async deleteCostCenter(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await costCenterService.deleteCostCenter(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'Cost center deleted successfully');
  }
}

export const costCenterController = new CostCenterController();

