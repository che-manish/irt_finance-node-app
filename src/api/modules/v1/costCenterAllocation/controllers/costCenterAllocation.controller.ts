import { Request, Response } from 'express';
import { costCenterAllocationService } from '../services/costCenterAllocation.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';
import {
  CreateCostCenterAllocationDto,
  UpdateCostCenterAllocationDto,
  GetCostCenterAllocationsQuery,
} from '../types/costCenterAllocation.types';

export class CostCenterAllocationController {
  async getAllCostCenterAllocations(req: Request, res: Response): Promise<void> {
    const rawQuery = req.query as any;
    // Clean empty string parameters
    const query: GetCostCenterAllocationsQuery = {
      companyId: rawQuery.companyId && rawQuery.companyId !== '' ? rawQuery.companyId : undefined,
      mainCostCenterId: rawQuery.mainCostCenterId && rawQuery.mainCostCenterId !== '' ? rawQuery.mainCostCenterId : undefined,
      status: rawQuery.status && rawQuery.status !== '' ? rawQuery.status : undefined,
      fromDate: rawQuery.fromDate && rawQuery.fromDate !== '' ? rawQuery.fromDate : undefined,
      toDate: rawQuery.toDate && rawQuery.toDate !== '' ? rawQuery.toDate : undefined,
      page: rawQuery.page ? Number(rawQuery.page) : 1,
      limit: rawQuery.limit ? Number(rawQuery.limit) : 10,
    };
    const result = await costCenterAllocationService.getAllCostCenterAllocations(query);
    ResponseHandler.success(res, result.data, 'Cost center allocations retrieved successfully', 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  }

  async getCostCenterAllocationById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const allocation = await costCenterAllocationService.getCostCenterAllocationById(id);
    ResponseHandler.success(res, allocation, 'Cost center allocation retrieved successfully');
  }

  async createCostCenterAllocation(req: AuthenticatedRequest, res: Response): Promise<void> {
    const data = req.body as CreateCostCenterAllocationDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const allocation = await costCenterAllocationService.createCostCenterAllocation(data, userId, ipAddress, userAgent);
    ResponseHandler.created(res, allocation, 'Cost center allocation created successfully');
  }

  async updateCostCenterAllocation(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const data = req.body as UpdateCostCenterAllocationDto;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const allocation = await costCenterAllocationService.updateCostCenterAllocation(id, data, userId, ipAddress, userAgent);
    ResponseHandler.success(res, allocation, 'Cost center allocation updated successfully');
  }

  async submitCostCenterAllocation(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const allocation = await costCenterAllocationService.submitCostCenterAllocation(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, allocation, 'Cost center allocation submitted successfully');
  }

  async cancelCostCenterAllocation(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const allocation = await costCenterAllocationService.cancelCostCenterAllocation(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, allocation, 'Cost center allocation cancelled successfully');
  }

  async deleteCostCenterAllocation(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { id } = req.params;
    const userId = req.user?.id;
    const ipAddress = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    const result = await costCenterAllocationService.deleteCostCenterAllocation(id, userId, ipAddress, userAgent);
    ResponseHandler.success(res, result, 'Cost center allocation deleted successfully');
  }
}

export const costCenterAllocationController = new CostCenterAllocationController();

