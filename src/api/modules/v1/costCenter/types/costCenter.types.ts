import { CostCenter } from '../../../../../db/schema';

export interface CreateCostCenterDto {
  name: string;
  costCenterNumber?: string;
  companyId: string;
  parentCostCenterId?: string;
  isGroup?: boolean;
  isActive?: boolean;
}

export interface UpdateCostCenterDto extends Partial<CreateCostCenterDto> {}

export interface CostCenterResponse extends CostCenter {}

export interface GetCostCentersQuery {
  companyId?: string;
  parentCostCenterId?: string;
  isGroup?: boolean;
  isActive?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

