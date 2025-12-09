import { Account } from '../../../../../db/schema';

export interface CreateAccountDto {
  accountName: string;
  accountNumber?: string;
  isGroup?: boolean;
  companyId: string;
  rootType?: 'Asset' | 'Liability' | 'Income' | 'Expense' | 'Equity';
  reportType?: 'Balance Sheet' | 'Profit and Loss';
  accountCurrency?: string;
  parentAccountId?: string;
  accountCategory?: string;
  accountType?: string;
  taxRate?: number;
  freezeAccount?: boolean;
  balanceMustBe?: string;
  isActive?: boolean;
}

export interface UpdateAccountDto extends Partial<CreateAccountDto> {}

export interface AccountResponse extends Account {
  balance?: number;
  children?: AccountResponse[];
}

export interface AccountTreeParams {
  companyId: string;
  rootType?: string;
}

