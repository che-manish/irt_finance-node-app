import { BankReconciliation, BankReconciliationEntry } from '../../../../../db/schema';

export interface CreateBankReconciliationEntryDto {
  voucherType: string;
  voucherNo: string;
  postingDate?: string;
  referenceDate?: string;
  debit?: string | number;
  credit?: string | number;
  amount?: string | number;
  clearanceDate?: string;
  isReconciled?: boolean;
  remarks?: string;
}

export interface CreateBankReconciliationDto {
  companyId: string;
  bankAccountId: string;
  accountId: string;
  fromDate: string; // ISO date string
  toDate: string; // ISO date string
  accountOpeningBalance?: string | number;
  bankStatementClosingBalance?: string | number;
  accountCurrency?: string;
  filterByReferenceDate?: boolean;
  fromReferenceDate?: string;
  toReferenceDate?: string;
  remarks?: string;
  entries?: CreateBankReconciliationEntryDto[];
}

export interface UpdateBankReconciliationDto extends Partial<CreateBankReconciliationDto> {
  entries?: CreateBankReconciliationEntryDto[];
}

export interface BankReconciliationResponse extends BankReconciliation {
  entries?: BankReconciliationEntry[];
}

export interface GetBankReconciliationsQuery {
  companyId?: string;
  bankAccountId?: string;
  status?: string;
  fromDate?: string;
  toDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}


