import { CreateCostCenterDto, UpdateCostCenterDto } from '../types/costCenter.types';
import { UnprocessableEntityError, NotFoundError } from '../../../../../shared/utils/errors';
import { costCenterRepository } from '../repositories/costCenter.repository';
import { companies } from '../../../../../db/schema';
import { db } from '../../../../../config/database';
import { eq } from 'drizzle-orm';

export class CostCenterValidation {
  /**
   * Main validation method - validates all Frappe business rules
   * Replicates Frappe's validate() method order
   */
  async validateCostCenter(
    data: CreateCostCenterDto | UpdateCostCenterDto,
    costCenterId?: string
  ): Promise<void> {
    // Replicate Frappe's validate() method order
    await this.validateMandatory(data);
    await this.validateParentCostCenter(data, costCenterId);
  }

  /**
   * Replicate Frappe's validate_mandatory()
   */
  private async validateMandatory(data: CreateCostCenterDto | UpdateCostCenterDto): Promise<void> {
    // Validate company exists
    if (data.companyId) {
      const [company] = await db
        .select()
        .from(companies)
        .where(eq(companies.id, data.companyId))
        .limit(1);

      if (!company) {
        throw new NotFoundError(`Company ${data.companyId} not found`);
      }

      // Root cost center name should match company name, and cannot have parent
      if (data.name === company.name) {
        if (data.parentCostCenterId) {
          throw new UnprocessableEntityError('Root cost center cannot have a parent cost center');
        }
      } else {
        // Non-root cost center must have parent
        if (!data.parentCostCenterId) {
          throw new UnprocessableEntityError('Please enter parent cost center');
        }
      }
    }
  }

  /**
   * Replicate Frappe's validate_parent_cost_center()
   */
  private async validateParentCostCenter(
    data: CreateCostCenterDto | UpdateCostCenterDto,
    costCenterId?: string
  ): Promise<void> {
    if (!data.parentCostCenterId) {
      return;
    }

    // Cannot be own parent
    if (costCenterId && data.parentCostCenterId === costCenterId) {
      throw new UnprocessableEntityError('Cost center cannot be its own parent');
    }

    // Validate parent exists and is a group
    const parent = await costCenterRepository.findById(data.parentCostCenterId);
    if (!parent) {
      throw new NotFoundError(`Parent cost center ${data.parentCostCenterId} not found`);
    }

    if (!parent.isGroup) {
      throw new UnprocessableEntityError(
        `${data.parentCostCenterId} is not a group node. Please select a group node as parent cost center`
      );
    }

    // Validate parent belongs to same company
    if (data.companyId && parent.companyId !== data.companyId) {
      throw new UnprocessableEntityError(
        `Parent cost center does not belong to company ${data.companyId}`
      );
    }
  }
}

export const costCenterValidation = new CostCenterValidation();

