import { costCenterRepository } from '../repositories/costCenter.repository';
import { CreateCostCenterDto, UpdateCostCenterDto, CostCenterResponse, GetCostCentersQuery } from '../types/costCenter.types';
import { NotFoundError, ConflictError } from '../../../../../shared/utils/errors';
import { costCenterValidation } from './costCenter.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { costCenterBusinessLogic } from './costCenter.businessLogic';

export class CostCenterService {
  /**
   * Get all cost centers with filters
   */
  async getAllCostCenters(filters?: GetCostCentersQuery): Promise<{
    data: CostCenterResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await costCenterRepository.findAll(filters);
    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  /**
   * Get cost center by ID
   */
  async getCostCenterById(id: string): Promise<CostCenterResponse> {
    const costCenter = await costCenterRepository.findById(id);
    if (!costCenter) {
      throw new NotFoundError(`Cost Center ${id} not found`);
    }
    return costCenter;
  }

  /**
   * Create cost center
   */
  async createCostCenter(
    data: CreateCostCenterDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<CostCenterResponse> {
    // Validate cost center data
    await costCenterValidation.validateCostCenter(data);

    // Create cost center
    const costCenter = await costCenterRepository.create({
      name: data.name,
      costCenterNumber: data.costCenterNumber,
      companyId: data.companyId,
      parentCostCenterId: data.parentCostCenterId,
      isGroup: data.isGroup || false,
      isActive: data.isActive !== undefined ? data.isActive : true,
      createdBy: userId,
      updatedBy: userId,
    });

    // Log activity
    if (userId) {
      await activityLogger.logCreate(
        userId,
        'Cost Center',
        costCenter.id,
        `Created Cost Center: ${costCenter.name}`,
        { ...data }
      );
    }

    return costCenter;
  }

  /**
   * Update cost center
   */
  async updateCostCenter(
    id: string,
    data: UpdateCostCenterDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<CostCenterResponse> {
    // Check if cost center exists
    const existing = await costCenterRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Cost Center ${id} not found`);
    }

    // Validate cost center data
    await costCenterValidation.validateCostCenter(data, id);

    // Validate group/ledger conversion
    if (data.isGroup !== undefined && data.isGroup !== existing.isGroup) {
      if (data.isGroup) {
        // Converting to group - check if has GL entries
        const hasGLEntries = await costCenterRepository.hasGLEntries(id);
        if (hasGLEntries) {
          throw new ConflictError('Cost Center with existing transactions cannot be converted to group');
        }
      } else {
        // Converting to ledger - check if has children
        const children = await costCenterRepository.findByParentId(id);
        if (children.length > 0) {
          throw new ConflictError('Cost Center with child nodes cannot be converted to ledger');
        }
        // Check if has GL entries
        const hasGLEntries = await costCenterRepository.hasGLEntries(id);
        if (hasGLEntries) {
          throw new ConflictError('Cost Center with existing transactions cannot be converted to ledger');
        }
      }
    }

    // Get previous data for activity log
    const previousData = { ...existing };

    // Update cost center
    const costCenter = await costCenterRepository.update(id, {
      ...data,
      updatedBy: userId,
    });

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Cost Center',
        costCenter.id,
        previousData,
        costCenter,
        `Updated Cost Center: ${costCenter.name}`,
        data,
        _ipAddress,
        _userAgent
      );
    }

    return costCenter;
  }

  /**
   * Validate cost center company
   * Uses business logic to validate company
   */
  validateCostCenterCompany(
    costCenterCompanyId: string,
    companyId: string
  ): boolean {
    return costCenterBusinessLogic.validateCostCenterCompany(costCenterCompanyId, companyId);
  }

  /**
   * Delete cost center (soft delete)
   */
  async deleteCostCenter(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ id: string; name: string; isActive: boolean }> {
    // Check if cost center exists
    const costCenter = await costCenterRepository.findById(id);
    if (!costCenter) {
      throw new NotFoundError(`Cost Center ${id} not found`);
    }

    // Check if cost center has children
    const children = await costCenterRepository.findByParentId(id);
    if (children.length > 0) {
      throw new ConflictError(`Cannot delete cost center ${costCenter.name} because it has ${children.length} child cost center(s)`);
    }

    // Soft delete (set isActive=false)
    await costCenterRepository.delete(id);
    const updated = await costCenterRepository.findById(id);

    // Log activity
    if (userId) {
      await activityLogger.logDelete(
        userId,
        'Cost Center',
        costCenter.id,
        `Deleted Cost Center: ${costCenter.name}`,
        costCenter
      );
    }

    return {
      id: costCenter.id,
      name: costCenter.name,
      isActive: updated?.isActive || false,
    };
  }
}

export const costCenterService = new CostCenterService();

