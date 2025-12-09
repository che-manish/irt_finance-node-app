import { BankAccount } from '../../../../../db/schema';

export interface CreateBankAccountDto {
  accountName: string;
  accountId?: string; // Company Account
  bank?: string;
  accountType?: string;
  accountSubtype?: string;
  isActive?: boolean;
  isDefault?: boolean;
  isCompanyAccount?: boolean;
  companyId?: string;
  partyType?: string;
  party?: string;
  iban?: string;
  branchCode?: string;
  bankAccountNo?: string;
  integrationId?: string;
  lastIntegrationDate?: string;
  mask?: string;
}

export interface UpdateBankAccountDto extends Partial<CreateBankAccountDto> {}

export interface BankAccountResponse extends BankAccount {}

export interface GetBankAccountsQuery {
  companyId?: string;
  partyType?: string;
  party?: string;
  isCompanyAccount?: boolean;
  isDefault?: boolean;
  isActive?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

