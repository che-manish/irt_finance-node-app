import { FiscalYear } from '../../../../../db/schema';

export interface CreateFiscalYearDto {
  year: string;
  yearStartDate: string; // ISO date string
  yearEndDate: string; // ISO date string
  isClosed?: boolean;
  autoCreatePeriods?: boolean;
  companyIds?: string[]; // Companies associated with this fiscal year
}

export interface UpdateFiscalYearDto extends Partial<CreateFiscalYearDto> {}

export interface FiscalYearResponse extends FiscalYear {
  companies?: string[];
}

export interface GetFiscalYearsQuery {
  year?: string;
  isClosed?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

