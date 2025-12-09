import { costCenterAllocationRepository } from '../repositories/costCenterAllocation.repository';
import {
  CreateCostCenterAllocationDto,
  UpdateCostCenterAllocationDto,
  CostCenterAllocationResponse,
  GetCostCenterAllocationsQuery,
} from '../types/costCenterAllocation.types';
import { NotFoundError, UnprocessableEntityError } from '../../../../../shared/utils/errors';
import { costCenterAllocationValidation } from './costCenterAllocation.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { NewCostCenterAllocationPercentage } from '../../../../../db/schema';
import { costCenterAllocationBusinessLogic } from './costCenterAllocation.businessLogic';

export class CostCenterAllocationService {
  /**
   * Get all cost center allocations with filters
   */
  async getAllCostCenterAllocations(filters?: GetCostCenterAllocationsQuery): Promise<{
    data: CostCenterAllocationResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await costCenterAllocationRepository.findAll(filters);

    // Fetch percentages for each allocation
    const allocationsWithPercentages = await Promise.all(
      result.data.map(async (allocation) => {
        const percentages = await costCenterAllocationRepository.findPercentagesByAllocationId(allocation.id);
        return {
          ...allocation,
          allocationPercentages: percentages,
        };
      })
    );

    return {
      data: allocationsWithPercentages,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  /**
   * Get cost center allocation by ID
   */
  async getCostCenterAllocationById(id: string): Promise<CostCenterAllocationResponse> {
    const allocation = await costCenterAllocationRepository.findById(id);
    if (!allocation) {
      throw new NotFoundError(`Cost Center Allocation ${id} not found`);
    }

    const percentages = await costCenterAllocationRepository.findPercentagesByAllocationId(allocation.id);

    return {
      ...allocation,
      allocationPercentages: percentages,
    };
  }

  /**
   * Create cost center allocation
   */
  async createCostCenterAllocation(
    data: CreateCostCenterAllocationDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<CostCenterAllocationResponse> {
    // Validate cost centers and company
    await costCenterAllocationValidation.validateCostCenter(data.mainCostCenterId);
    await costCenterAllocationValidation.validateCompany(data.companyId);

    for (const percentage of data.allocationPercentages) {
      await costCenterAllocationValidation.validateCostCenter(percentage.costCenterId);
    }

    // Validate allocation data
    await costCenterAllocationValidation.validateCostCenterAllocation(data);

    // Prepare percentages
    const percentages: NewCostCenterAllocationPercentage[] = data.allocationPercentages.map((p) => ({
      costCenterAllocationId: '', // Will be set by repository
      costCenterId: p.costCenterId,
      percentage: p.percentage,
    }));

    // Create allocation
    const allocation = await costCenterAllocationRepository.create(
      {
        mainCostCenterId: data.mainCostCenterId,
        companyId: data.companyId,
        validFrom: data.validFrom,
        status: 'Draft',
        amendedFrom: data.amendedFrom || null,
        isActive: true,
        createdBy: userId,
        updatedBy: userId,
      },
      percentages
    );

    // Log activity
    if (userId) {
      await activityLogger.logCreate(
        userId,
        'Cost Center Allocation',
        allocation.id,
        `Created Cost Center Allocation for ${data.mainCostCenterId}`,
        { ...data }
      );
    }

    const allocationPercentages = await costCenterAllocationRepository.findPercentagesByAllocationId(allocation.id);

    return {
      ...allocation,
      allocationPercentages,
    };
  }

  /**
   * Update cost center allocation
   */
  async updateCostCenterAllocation(
    id: string,
    data: UpdateCostCenterAllocationDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<CostCenterAllocationResponse> {
    // Check if allocation exists
    const existing = await costCenterAllocationRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Cost Center Allocation ${id} not found`);
    }

    // Cannot update submitted allocations
    if (existing.status === 'Submitted') {
      throw new UnprocessableEntityError('Cannot update a submitted Cost Center Allocation');
    }

    // Validate cost centers and company if provided
    if (data.mainCostCenterId) {
      await costCenterAllocationValidation.validateCostCenter(data.mainCostCenterId);
    }
    if (data.companyId) {
      await costCenterAllocationValidation.validateCompany(data.companyId);
    }
    if (data.allocationPercentages) {
      for (const percentage of data.allocationPercentages) {
        await costCenterAllocationValidation.validateCostCenter(percentage.costCenterId);
      }
    }

    // Validate allocation data
    await costCenterAllocationValidation.validateCostCenterAllocation(
      {
        ...data,
        mainCostCenterId: data.mainCostCenterId || existing.mainCostCenterId,
        companyId: data.companyId || existing.companyId,
        validFrom: data.validFrom || existing.validFrom,
      },
      id
    );

    // Get previous data for activity log
    const previousPercentages = await costCenterAllocationRepository.findPercentagesByAllocationId(id);
    const previousData = {
      ...existing,
      allocationPercentages: previousPercentages,
    };

    // Prepare percentages if provided
    const percentages: NewCostCenterAllocationPercentage[] | undefined = data.allocationPercentages
      ? data.allocationPercentages.map((p) => ({
          costCenterAllocationId: id,
          costCenterId: p.costCenterId,
          percentage: p.percentage,
        }))
      : undefined;

    // Update allocation
    const allocation = await costCenterAllocationRepository.update(
      id,
      {
        mainCostCenterId: data.mainCostCenterId,
        companyId: data.companyId,
        validFrom: data.validFrom,
        amendedFrom: data.amendedFrom,
        updatedBy: userId,
      },
      percentages
    );

    // Log activity
    if (userId) {
      const currentPercentages = await costCenterAllocationRepository.findPercentagesByAllocationId(allocation.id);
      await activityLogger.logUpdate(
        userId,
        'Cost Center Allocation',
        allocation.id,
        previousData,
        { ...allocation, allocationPercentages: currentPercentages },
        `Updated Cost Center Allocation for ${allocation.mainCostCenterId}`,
        data,
        _ipAddress,
        _userAgent
      );
    }

    const allocationPercentages = await costCenterAllocationRepository.findPercentagesByAllocationId(allocation.id);

    return {
      ...allocation,
      allocationPercentages,
    };
  }

  /**
   * Submit cost center allocation
   */
  async submitCostCenterAllocation(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<CostCenterAllocationResponse> {
    const allocation = await costCenterAllocationRepository.findById(id);
    if (!allocation) {
      throw new NotFoundError(`Cost Center Allocation ${id} not found`);
    }

    if (allocation.status === 'Submitted') {
      throw new UnprocessableEntityError('Cost Center Allocation is already submitted');
    }

    if (allocation.status === 'Cancelled') {
      throw new UnprocessableEntityError('Cannot submit a cancelled Cost Center Allocation');
    }

    // Validate before submitting
    const percentages = await costCenterAllocationRepository.findPercentagesByAllocationId(id);
    await costCenterAllocationValidation.validateCostCenterAllocation(
      {
        mainCostCenterId: allocation.mainCostCenterId,
        companyId: allocation.companyId,
        validFrom: allocation.validFrom,
        allocationPercentages: percentages.map((p) => ({
          costCenterId: p.costCenterId,
          percentage: p.percentage,
        })),
      },
      id
    );

    const previousData = { ...allocation };

    // Update status to Submitted
    const updatedAllocation = await costCenterAllocationRepository.updateStatus(id, 'Submitted');

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Cost Center Allocation',
        updatedAllocation.id,
        previousData,
        updatedAllocation,
        `Submitted Cost Center Allocation for ${updatedAllocation.mainCostCenterId}`,
        { status: 'Submitted' },
        _ipAddress,
        _userAgent
      );
    }

    const allocationPercentages = await costCenterAllocationRepository.findPercentagesByAllocationId(updatedAllocation.id);

    return {
      ...updatedAllocation,
      allocationPercentages,
    };
  }

  /**
   * Cancel cost center allocation
   */
  async cancelCostCenterAllocation(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<CostCenterAllocationResponse> {
    const allocation = await costCenterAllocationRepository.findById(id);
    if (!allocation) {
      throw new NotFoundError(`Cost Center Allocation ${id} not found`);
    }

    if (allocation.status === 'Cancelled') {
      throw new UnprocessableEntityError('Cost Center Allocation is already cancelled');
    }

    const previousData = { ...allocation };

    // Update status to Cancelled
    const updatedAllocation = await costCenterAllocationRepository.updateStatus(id, 'Cancelled');

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Cost Center Allocation',
        updatedAllocation.id,
        previousData,
        updatedAllocation,
        `Cancelled Cost Center Allocation for ${updatedAllocation.mainCostCenterId}`,
        { status: 'Cancelled' },
        _ipAddress,
        _userAgent
      );
    }

    const allocationPercentages = await costCenterAllocationRepository.findPercentagesByAllocationId(updatedAllocation.id);

    return {
      ...updatedAllocation,
      allocationPercentages,
    };
  }

  /**
   * Apply cost center allocation to an amount
   * Uses business logic to calculate allocated amounts
   */
  applyAllocation(
    mainAmount: number,
    allocationPercentages: Array<{ costCenterId: string; percentage: number }>
  ): Array<{ costCenterId: string; allocatedAmount: number }> {
    return costCenterAllocationBusinessLogic.applyAllocation(mainAmount, allocationPercentages);
  }

  /**
   * Delete cost center allocation (soft delete)
   */
  async deleteCostCenterAllocation(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ id: string; mainCostCenterId: string }> {
    const allocation = await costCenterAllocationRepository.findById(id);
    if (!allocation) {
      throw new NotFoundError(`Cost Center Allocation ${id} not found`);
    }

    if (allocation.status === 'Submitted') {
      throw new UnprocessableEntityError('Cannot delete a submitted Cost Center Allocation. Cancel it first.');
    }

    // Soft delete allocation
    await costCenterAllocationRepository.delete(id);

    // Log activity
    if (userId) {
      await activityLogger.logDelete(
        userId,
        'Cost Center Allocation',
        allocation.id,
        `Deleted Cost Center Allocation for ${allocation.mainCostCenterId}`,
        allocation
      );
    }

    return {
      id: allocation.id,
      mainCostCenterId: allocation.mainCostCenterId,
    };
  }
}

export const costCenterAllocationService = new CostCenterAllocationService();

