/**
 * Cost Center Allocation Business Logic Functions
 * Replicates Frappe's business logic functions (not just validations)
 */

import { roundTo } from '../../../../../shared/utils/helpers';

export interface AllocationPercentage {
  costCenterId: string;
  percentage: number;
}

export class CostCenterAllocationBusinessLogic {
  /**
   * Replicate Frappe's apply_allocation()
   * Applies cost center allocation percentages to an amount
   */
  applyAllocation(
    mainAmount: number,
    allocationPercentages: AllocationPercentage[]
  ): Array<{ costCenterId: string; allocatedAmount: number }> {
    const allocations: Array<{ costCenterId: string; allocatedAmount: number }> = [];

    for (const allocation of allocationPercentages) {
      const allocatedAmount = (mainAmount * allocation.percentage) / 100;
      allocations.push({
        costCenterId: allocation.costCenterId,
        allocatedAmount: roundTo(allocatedAmount, 2),
      });
    }

    return allocations;
  }
}

export const costCenterAllocationBusinessLogic = new CostCenterAllocationBusinessLogic();

