import { CreateBudgetDto, UpdateBudgetDto } from '../types/budget.types';
import { UnprocessableEntityError, ConflictError, NotFoundError } from '../../../../../shared/utils/errors';
import { budgetRepository } from '../repositories/budget.repository';
import { fiscalYears, accounts } from '../../../../../db/schema';
import { db } from '../../../../../config/database';
import { eq } from 'drizzle-orm';

interface FiscalYearDetails {
  id: string;
  yearStartDate: string;
  yearEndDate: string;
}

interface AccountDetails {
  id: string;
  companyId: string;
  isActive: boolean;
  rootType: string | null;
}


export class BudgetValidation {
  /**
   * Main validation method - validates all Frappe business rules
   * Replicates Frappe's validate() method order
   */
  async validateBudget(
    data: CreateBudgetDto | UpdateBudgetDto,
    budgetId?: string
  ): Promise<void> {
    // Replicate Frappe's validate() method order
    this.validateBudgetAgainst(data);
    await this.validateBudgetAmount(data);
    await this.validateFiscalYear(data);
    await this.setFiscalYearDates(data);
    await this.validateDuplicate(data, budgetId);
    await this.validateAccount(data);
    this.setNullValue(data);
    this.validateApplicableFor(data);
    // validate_existing_expenses() - skipped as requires GL entry analysis
  }

  /**
   * Replicate Frappe's validate_budget_against check
   */
  private validateBudgetAgainst(data: CreateBudgetDto | UpdateBudgetDto): void {
    if (!data.budgetAgainst) {
      throw new UnprocessableEntityError('Budget Against is required');
    }

    if (data.budgetAgainst === 'Cost Center' && !data.costCenterId) {
      throw new UnprocessableEntityError('Cost Center is mandatory when Budget Against is Cost Center');
    }

    if (data.budgetAgainst === 'Project' && !data.project) {
      throw new UnprocessableEntityError('Project is mandatory when Budget Against is Project');
    }
  }

  /**
   * Replicate Frappe's validate_budget_amount()
   */
  private async validateBudgetAmount(data: CreateBudgetDto | UpdateBudgetDto): Promise<void> {
    const amount = typeof data.budgetAmount === 'string' ? parseFloat(data.budgetAmount) : data.budgetAmount;
    if (!amount || amount <= 0) {
      throw new UnprocessableEntityError(`Budget Amount cannot be ${data.budgetAmount}. It must be greater than zero.`);
    }
  }

  /**
   * Replicate Frappe's validate_fiscal_year()
   */
  private async validateFiscalYear(data: CreateBudgetDto | UpdateBudgetDto): Promise<void> {
    if (data.fromFiscalYearId) {
      await this.validateFiscalYearCompany(data.fromFiscalYearId, data.companyId!);
    }
    if (data.toFiscalYearId) {
      await this.validateFiscalYearCompany(data.toFiscalYearId, data.companyId!);
    }
  }

  /**
   * Replicate Frappe's validate_fiscal_year_company()
   */
  private async validateFiscalYearCompany(fiscalYearId: string, _companyId: string): Promise<void> {
    const fiscalYear = await this.getFiscalYearDetails(fiscalYearId);
    if (!fiscalYear) {
      throw new NotFoundError(`Fiscal Year ${fiscalYearId} not found`);
    }

    // In Frappe, fiscal years can be linked to specific companies
    // For now, we'll just validate the fiscal year exists
    // In a full implementation, check fiscal_year_companies table
  }

  /**
   * Replicate Frappe's set_fiscal_year_dates()
   */
  private async setFiscalYearDates(data: CreateBudgetDto | UpdateBudgetDto): Promise<void> {
    if (data.fromFiscalYearId) {
      const fiscalYear = await this.getFiscalYearDetails(data.fromFiscalYearId);
      if (fiscalYear) {
        (data as any).budgetStartDate = fiscalYear.yearStartDate;
      }
    }

    if (data.toFiscalYearId) {
      const fiscalYear = await this.getFiscalYearDetails(data.toFiscalYearId);
      if (fiscalYear) {
        (data as any).budgetEndDate = fiscalYear.yearEndDate;
      }
    }

    // Validate start date is not greater than end date
    if ((data as any).budgetStartDate && (data as any).budgetEndDate) {
      if (new Date((data as any).budgetStartDate) > new Date((data as any).budgetEndDate)) {
        throw new UnprocessableEntityError('From Fiscal Year cannot be greater than To Fiscal Year');
      }
    }
  }

  /**
   * Replicate Frappe's validate_duplicate()
   */
  private async validateDuplicate(
    data: CreateBudgetDto | UpdateBudgetDto,
    budgetId?: string
  ): Promise<void> {
    if (!data.companyId || !data.accountId || !data.fromFiscalYearId || !data.toFiscalYearId) {
      return; // Required fields not provided, will be caught by other validations
    }

    const existing = await budgetRepository.checkDuplicate({
      companyId: data.companyId,
      budgetAgainst: data.budgetAgainst!,
      costCenterId: data.costCenterId,
      project: data.project,
      accountId: data.accountId,
      fromFiscalYearId: data.fromFiscalYearId,
      toFiscalYearId: data.toFiscalYearId,
      excludeId: budgetId,
    });

    if (existing) {
      const againstField = data.budgetAgainst === 'Cost Center' ? 'Cost Center' : 'Project';
      const againstValue = data.budgetAgainst === 'Cost Center' ? data.costCenterId : data.project;
      throw new ConflictError(
        `Budget already exists for Account ${data.accountId} against ${againstField} ${againstValue} for the selected Fiscal Year`
      );
    }
  }

  /**
   * Replicate Frappe's validate_account()
   */
  private async validateAccount(data: CreateBudgetDto | UpdateBudgetDto): Promise<void> {
    if (!data.accountId) {
      return;
    }

    const account = await this.getAccountDetails(data.accountId);
    if (!account) {
      throw new NotFoundError(`Account ${data.accountId} not found`);
    }

    if (!account.isActive) {
      throw new UnprocessableEntityError(`Account ${data.accountId} is inactive`);
    }

    // Validate account belongs to company
    if (data.companyId && account.companyId !== data.companyId) {
      throw new UnprocessableEntityError(`Account ${data.accountId} does not belong to company ${data.companyId}`);
    }

    // Budget should typically be for Expense accounts
    // But Frappe allows any account type, so we'll just validate it exists
  }

  /**
   * Replicate Frappe's set_null_value()
   */
  private setNullValue(data: CreateBudgetDto | UpdateBudgetDto): void {
    // Set null for fields based on budget_against
    if (data.budgetAgainst === 'Cost Center') {
      (data as any).project = null;
    } else if (data.budgetAgainst === 'Project') {
      (data as any).costCenterId = null;
    }
  }

  /**
   * Replicate Frappe's validate_applicable_for()
   */
  private validateApplicableFor(data: CreateBudgetDto | UpdateBudgetDto): void {
    // If applicable_on_booking_actual_expenses is true, action fields should be set
    if (data.applicableOnBookingActualExpenses) {
      if (!data.actionIfAnnualBudgetExceeded) {
        (data as any).actionIfAnnualBudgetExceeded = 'Warn';
      }
      if (!data.actionIfAccumulatedMonthlyBudgetExceeded) {
        (data as any).actionIfAccumulatedMonthlyBudgetExceeded = 'Warn';
      }
    }

    // Similar for other applicable flags
    if (data.applicableOnMaterialRequest) {
      if (!data.actionIfAnnualBudgetExceededOnMr) {
        (data as any).actionIfAnnualBudgetExceededOnMr = 'Warn';
      }
      if (!data.actionIfAccumulatedMonthlyBudgetExceededOnMr) {
        (data as any).actionIfAccumulatedMonthlyBudgetExceededOnMr = 'Warn';
      }
    }

    if (data.applicableOnPurchaseOrder) {
      if (!data.actionIfAnnualBudgetExceededOnPo) {
        (data as any).actionIfAnnualBudgetExceededOnPo = 'Warn';
      }
      if (!data.actionIfAccumulatedMonthlyBudgetExceededOnPo) {
        (data as any).actionIfAccumulatedMonthlyBudgetExceededOnPo = 'Warn';
      }
    }

    if (data.applicableOnCumulativeExpense) {
      if (!data.actionIfAnnualExceededOnCumulativeExpense) {
        (data as any).actionIfAnnualExceededOnCumulativeExpense = 'Warn';
      }
      if (!data.actionIfAccumulatedMonthlyExceededOnCumulativeExpense) {
        (data as any).actionIfAccumulatedMonthlyExceededOnCumulativeExpense = 'Warn';
      }
    }
  }

  /**
   * Get fiscal year details
   */
  private async getFiscalYearDetails(fiscalYearId: string): Promise<FiscalYearDetails | null> {
    const [fiscalYear] = await db
      .select()
      .from(fiscalYears)
      .where(eq(fiscalYears.id, fiscalYearId))
      .limit(1);

    if (!fiscalYear) {
      return null;
    }

    return {
      id: fiscalYear.id,
      yearStartDate: fiscalYear.yearStartDate,
      yearEndDate: fiscalYear.yearEndDate,
    };
  }

  /**
   * Get account details
   */
  private async getAccountDetails(accountId: string): Promise<AccountDetails | null> {
    const [account] = await db
      .select()
      .from(accounts)
      .where(eq(accounts.id, accountId))
      .limit(1);

    if (!account) {
      return null;
    }

    return {
      id: account.id,
      companyId: account.companyId,
      isActive: account.isActive,
      rootType: account.rootType,
    };
  }

}

export const budgetValidation = new BudgetValidation();

