import { TaxCategory } from '../../../../../db/schema';

export interface CreateTaxCategoryDto {
  title: string;
}

export interface UpdateTaxCategoryDto extends Partial<CreateTaxCategoryDto> {}

export interface TaxCategoryResponse extends TaxCategory {}

export interface GetTaxCategoriesQuery {
  search?: string;
  page?: number;
  limit?: number;
}

