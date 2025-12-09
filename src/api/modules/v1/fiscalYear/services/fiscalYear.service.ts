import { fiscalYearRepository } from '../repositories/fiscalYear.repository';
import { CreateFiscalYearDto, UpdateFiscalYearDto, FiscalYearResponse, GetFiscalYearsQuery } from '../types/fiscalYear.types';
import { NotFoundError } from '../../../../../shared/utils/errors';
import { fiscalYearValidation } from './fiscalYear.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { fiscalYearBusinessLogic } from './fiscalYear.businessLogic';

export class FiscalYearService {
  async getAllFiscalYears(filters?: GetFiscalYearsQuery): Promise<{
    data: FiscalYearResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await fiscalYearRepository.findAll(filters);
    
    // Get companies for each fiscal year
    const dataWithCompanies = await Promise.all(
      result.data.map(async (fy) => {
        const companies = await fiscalYearRepository.getCompanies(fy.id);
        return { ...fy, companies };
      })
    );

    return {
      data: dataWithCompanies,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  async getFiscalYearById(id: string): Promise<FiscalYearResponse> {
    const fiscalYear = await fiscalYearRepository.findById(id);
    if (!fiscalYear) {
      throw new NotFoundError(`Fiscal Year ${id} not found`);
    }
    const companies = await fiscalYearRepository.getCompanies(id);
    return { ...fiscalYear, companies };
  }

  async createFiscalYear(
    data: CreateFiscalYearDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<FiscalYearResponse> {
    await fiscalYearValidation.validateFiscalYear(data);

    const fiscalYear = await fiscalYearRepository.create(
      {
        year: data.year,
        yearStartDate: data.yearStartDate,
        yearEndDate: data.yearEndDate,
        isClosed: data.isClosed || false,
        autoCreatePeriods: data.autoCreatePeriods !== false,
        createdBy: userId,
        updatedBy: userId,
      },
      data.companyIds
    );

    const companies = await fiscalYearRepository.getCompanies(fiscalYear.id);

    if (userId) {
      await activityLogger.logCreate(
        userId,
        'Fiscal Year',
        fiscalYear.id,
        `Created Fiscal Year: ${fiscalYear.year}`,
        { ...data }
      );
    }

    return { ...fiscalYear, companies };
  }

  async updateFiscalYear(
    id: string,
    data: UpdateFiscalYearDto,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<FiscalYearResponse> {
    const existing = await fiscalYearRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Fiscal Year ${id} not found`);
    }

    await fiscalYearValidation.validateFiscalYear(data, id);

    const previousData = { ...existing };

    const fiscalYear = await fiscalYearRepository.update(
      id,
      {
        ...data,
        updatedBy: userId,
      },
      data.companyIds
    );

    const companies = await fiscalYearRepository.getCompanies(id);

    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Fiscal Year',
        fiscalYear.id,
        previousData,
        fiscalYear,
        `Updated Fiscal Year: ${fiscalYear.year}`,
        data,
        ipAddress,
        userAgent
      );
    }

    return { ...fiscalYear, companies };
  }

  /**
   * Check for overlapping fiscal years
   * Uses business logic to check overlaps
   */
  checkOverlap(
    yearStartDate: string,
    yearEndDate: string,
    existingYears: Array<{ yearStartDate: string; yearEndDate: string }>
  ): boolean {
    return fiscalYearBusinessLogic.checkOverlap(yearStartDate, yearEndDate, existingYears);
  }

  /**
   * Validate fiscal year dates
   * Uses business logic to validate dates
   */
  validateDates(
    yearStartDate: string,
    yearEndDate: string
  ): boolean {
    return fiscalYearBusinessLogic.validateDates(yearStartDate, yearEndDate);
  }

  async deleteFiscalYear(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ id: string; year: string }> {
    const fiscalYear = await fiscalYearRepository.findById(id);
    if (!fiscalYear) {
      throw new NotFoundError(`Fiscal Year ${id} not found`);
    }

    await fiscalYearRepository.delete(id);

    if (userId) {
      await activityLogger.logDelete(
        userId,
        'Fiscal Year',
        fiscalYear.id,
        `Deleted Fiscal Year: ${fiscalYear.year}`,
        fiscalYear
      );
    }

    return {
      id: fiscalYear.id,
      year: fiscalYear.year,
    };
  }
}

export const fiscalYearService = new FiscalYearService();

