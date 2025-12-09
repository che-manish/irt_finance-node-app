import { FinanceBook } from '../../../../../db/schema';

export interface CreateFinanceBookDto {
  financeBookName: string;
}

export interface UpdateFinanceBookDto extends Partial<CreateFinanceBookDto> {}

export interface FinanceBookResponse extends FinanceBook {}

export interface GetFinanceBooksQuery {
  search?: string;
  page?: number;
  limit?: number;
}

