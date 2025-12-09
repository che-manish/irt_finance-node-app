import { AccountClosingBalance } from '../../../../../db/schema';

export interface CreateAccountClosingBalanceDto {
  closingDate: string; // ISO date string
  accountId: string;
  costCenterId?: string;
  debit?: string; // Decimal as string
  credit?: string; // Decimal as string
  accountCurrency?: string;
  debitInAccountCurrency?: string; // Decimal as string
  creditInAccountCurrency?: string; // Decimal as string
  project?: string;
  companyId: string;
  financeBookId?: string;
  periodClosingVoucher?: string;
  isPeriodClosingVoucherEntry?: boolean;
  reportingCurrencyExchangeRate?: string; // Decimal as string
  debitInReportingCurrency?: string; // Decimal as string
  creditInReportingCurrency?: string; // Decimal as string
}

export interface UpdateAccountClosingBalanceDto extends Partial<CreateAccountClosingBalanceDto> {}

export interface AccountClosingBalanceResponse extends AccountClosingBalance {}

export interface GetAccountClosingBalancesQuery {
  companyId?: string;
  accountId?: string;
  costCenterId?: string;
  financeBookId?: string;
  periodClosingVoucher?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

