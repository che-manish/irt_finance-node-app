import { CostCenterAllocation, CostCenterAllocationPercentage } from '../../../../../db/schema';

export interface CreateCostCenterAllocationPercentageDto {
  costCenterId: string;
  percentage: string; // Decimal as string
}

export interface CreateCostCenterAllocationDto {
  mainCostCenterId: string;
  companyId: string;
  validFrom: string; // ISO date string
  allocationPercentages: CreateCostCenterAllocationPercentageDto[];
  amendedFrom?: string;
}

export interface UpdateCostCenterAllocationDto extends Partial<Omit<CreateCostCenterAllocationDto, 'allocationPercentages'>> {
  allocationPercentages?: CreateCostCenterAllocationPercentageDto[];
}

export interface CostCenterAllocationResponse extends CostCenterAllocation {
  allocationPercentages?: CostCenterAllocationPercentage[];
}

export interface GetCostCenterAllocationsQuery {
  companyId?: string;
  mainCostCenterId?: string;
  status?: 'Draft' | 'Submitted' | 'Cancelled';
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

