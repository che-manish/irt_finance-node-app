import { Response, NextFunction } from 'express';
import { assetService } from '../services/asset.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { paginate } from '../../../../../shared/utils/helpers';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';

export class AssetController {
  async getAllAssets(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const {
        companyId,
        status,
        assetCategory,
        location,
        search,
        page = '1',
        limit = '10',
      } = req.query;

      const filters: any = {};
      if (companyId && companyId !== '') filters.companyId = companyId as string;
      if (status && status !== '') filters.status = status as string;
      if (assetCategory && assetCategory !== '') filters.assetCategory = assetCategory as string;
      if (location && location !== '') filters.location = location as string;
      if (search && search !== '') filters.search = search as string;

      const assets = await assetService.getAllAssets(filters);
      
      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const paginated = paginate(assets, pageNum, limitNum);

      return ResponseHandler.success(
        res,
        paginated.data,
        'Assets retrieved successfully',
        200,
        paginated.meta
      );
    } catch (error) {
      next(error);
    }
  }

  async getAssetById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const asset = await assetService.getAssetById(id);
      return ResponseHandler.success(res, asset, 'Asset retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async createAsset(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const asset = await assetService.createAsset(
        req.body,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.created(res, asset, 'Asset created successfully');
    } catch (error) {
      next(error);
    }
  }

  async updateAsset(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const asset = await assetService.updateAsset(
        id,
        req.body,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, asset, 'Asset updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async deleteAsset(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const asset = await assetService.deleteAsset(
        id,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, asset, 'Asset deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  async submitAsset(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const asset = await assetService.submitAsset(
        id,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, asset, 'Asset submitted successfully');
    } catch (error) {
      next(error);
    }
  }

  async cancelAsset(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { id } = req.params;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;
      const asset = await assetService.cancelAsset(
        id,
        req.user?.id,
        ipAddress,
        userAgent
      );
      return ResponseHandler.success(res, asset, 'Asset cancelled successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const assetController = new AssetController();

