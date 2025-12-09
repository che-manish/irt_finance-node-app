import { Company } from '../../../../../db/schema';

export interface CreateCompanyDto {
  name: string;
  companyName?: string;
  abbr?: string;
  defaultCurrency?: string;
  country?: string;
  isGroup?: boolean;
  parentCompany?: string;
}

export interface UpdateCompanyDto extends Partial<CreateCompanyDto> {}

export interface CompanyResponse extends Company {}

export interface GetCompaniesQuery {
  isGroup?: boolean;
  parentCompany?: string;
  search?: string;
  page?: number;
  limit?: number;
}

