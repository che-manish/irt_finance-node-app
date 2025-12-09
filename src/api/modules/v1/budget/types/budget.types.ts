import { Budget, BudgetDistribution } from '../../../../../db/schema';

export interface CreateBudgetDistributionDto {
  fiscalYearId?: string;
  month?: string;
  quarter?: string;
  halfYear?: string;
  budgetAmount?: number | string;
  percentage?: number | string;
}

export interface CreateBudgetDto {
  namingSeries?: string;
  budgetAgainst: 'Cost Center' | 'Project';
  companyId: string;
  costCenterId?: string;
  project?: string;
  accountId: string;
  fromFiscalYearId: string;
  toFiscalYearId: string;
  distributionFrequency: 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Yearly';
  budgetAmount: number | string;
  distributeEqually?: boolean;
  applicableOnMaterialRequest?: boolean;
  actionIfAnnualBudgetExceededOnMr?: 'Stop' | 'Warn' | 'Ignore';
  actionIfAccumulatedMonthlyBudgetExceededOnMr?: 'Stop' | 'Warn' | 'Ignore';
  applicableOnPurchaseOrder?: boolean;
  actionIfAnnualBudgetExceededOnPo?: 'Stop' | 'Warn' | 'Ignore';
  actionIfAccumulatedMonthlyBudgetExceededOnPo?: 'Stop' | 'Warn' | 'Ignore';
  applicableOnBookingActualExpenses?: boolean;
  actionIfAnnualBudgetExceeded?: 'Stop' | 'Warn' | 'Ignore';
  actionIfAccumulatedMonthlyBudgetExceeded?: 'Stop' | 'Warn' | 'Ignore';
  applicableOnCumulativeExpense?: boolean;
  actionIfAnnualExceededOnCumulativeExpense?: 'Stop' | 'Warn' | 'Ignore';
  actionIfAccumulatedMonthlyExceededOnCumulativeExpense?: 'Stop' | 'Warn' | 'Ignore';
  revisionOf?: string;
  distributions?: CreateBudgetDistributionDto[];
}

export interface UpdateBudgetDto extends Partial<CreateBudgetDto> {
  status?: 'Draft' | 'Submitted' | 'Cancelled';
}

export interface BudgetResponse extends Omit<Budget, 'budgetAmount'> {
  budgetAmount: string;
  distributions?: BudgetDistribution[];
}

export interface GetBudgetsQuery {
  companyId?: string;
  budgetAgainst?: 'Cost Center' | 'Project';
  costCenterId?: string;
  project?: string;
  accountId?: string;
  fromFiscalYearId?: string;
  toFiscalYearId?: string;
  status?: 'Draft' | 'Submitted' | 'Cancelled';
  search?: string;
  page?: number;
  limit?: number;
}

