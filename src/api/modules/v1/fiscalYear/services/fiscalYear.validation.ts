import { CreateFiscalYearDto, UpdateFiscalYearDto } from '../types/fiscalYear.types';
import { UnprocessableEntityError, ConflictError } from '../../../../../shared/utils/errors';
import { fiscalYearRepository } from '../repositories/fiscalYear.repository';

export class FiscalYearValidation {
  /**
   * Main validation method - validates all Frappe business rules
   * Replicates Frappe's validate() method order
   */
  async validateFiscalYear(
    data: CreateFiscalYearDto | UpdateFiscalYearDto,
    fiscalYearId?: string
  ): Promise<void> {
    // Replicate Frappe's validate() method order
    await this.validateDates(data, fiscalYearId);
    await this.validateOverlap(data, fiscalYearId);
  }

  /**
   * Replicate Frappe's validate_dates()
   */
  private async validateDates(
    data: CreateFiscalYearDto | UpdateFiscalYearDto,
    fiscalYearId?: string
  ): Promise<void> {
    if (!data.yearStartDate || !data.yearEndDate) {
      return;
    }

    const startDate = new Date(data.yearStartDate);
    const endDate = new Date(data.yearEndDate);

    // Validate start date is before end date
    if (startDate >= endDate) {
      throw new UnprocessableEntityError('Year Start Date must be before Year End Date');
    }

    // If updating, check if dates are being changed
    if (fiscalYearId) {
      const existing = await fiscalYearRepository.findById(fiscalYearId);
      if (existing) {
        const existingStart = new Date(existing.yearStartDate);
        const existingEnd = new Date(existing.yearEndDate);

        if (
          startDate.getTime() !== existingStart.getTime() ||
          endDate.getTime() !== existingEnd.getTime()
        ) {
          throw new UnprocessableEntityError(
            'Cannot change Fiscal Year Start Date and Fiscal Year End Date once the Fiscal Year is saved.'
          );
        }
      }
    }

    // Validate fiscal year is approximately one year (allow some flexibility for short years)
    const daysDiff = Math.abs((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    if (daysDiff > 370) {
      throw new UnprocessableEntityError(
        'Fiscal Year End Date should be approximately one year after Fiscal Year Start Date'
      );
    }
  }

  /**
   * Replicate Frappe's validate_overlap()
   */
  private async validateOverlap(
    data: CreateFiscalYearDto | UpdateFiscalYearDto,
    fiscalYearId?: string
  ): Promise<void> {
    if (!data.yearStartDate || !data.yearEndDate) {
      return;
    }

    const overlapping = await fiscalYearRepository.checkOverlap(
      data.yearStartDate,
      data.yearEndDate,
      fiscalYearId,
      data.companyIds
    );

    if (overlapping.length > 0) {
      throw new ConflictError(
        `Year start date or end date is overlapping with existing fiscal year(s). To avoid please set company.`
      );
    }
  }
}

export const fiscalYearValidation = new FiscalYearValidation();

