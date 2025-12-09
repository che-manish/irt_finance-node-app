import { CreateAccountClosingBalanceDto, UpdateAccountClosingBalanceDto } from '../types/accountClosingBalance.types';
import { UnprocessableEntityError } from '../../../../../shared/utils/errors';
import { accounts, companies, costCenters, financeBooks } from '../../../../../db/schema';
import { db } from '../../../../../config/database';
import { eq } from 'drizzle-orm';

interface AccountDetails {
  id: string;
  companyId: string;
  isActive: boolean;
}

interface CompanyDetails {
  id: string;
}

interface CostCenterDetails {
  id: string;
  companyId: string;
  isActive: boolean;
}

interface FinanceBookDetails {
  id: string;
  isActive: boolean;
}

export class AccountClosingBalanceValidation {
  /**
   * Main validation method - validates all Frappe business rules
   * Frappe Account Closing Balance has no custom validation (just pass)
   * We'll add basic validations for data integrity
   */
  async validateAccountClosingBalance(
    data: CreateAccountClosingBalanceDto | UpdateAccountClosingBalanceDto
  ): Promise<void> {
    // Frappe Account Closing Balance has no custom validation methods
    // We'll validate that referenced entities exist and are active
    if (data.accountId) {
      await this.validateAccount(data.accountId);
    }
    if (data.companyId) {
      await this.validateCompany(data.companyId);
    }
    if (data.costCenterId) {
      await this.validateCostCenter(data.costCenterId, data.companyId);
    }
    if (data.financeBookId) {
      await this.validateFinanceBook(data.financeBookId);
    }
  }

  /**
   * Validate account exists and is active
   */
  async validateAccount(accountId: string): Promise<AccountDetails> {
    const [account] = await db
      .select()
      .from(accounts)
      .where(eq(accounts.id, accountId))
      .limit(1);

    if (!account) {
      throw new UnprocessableEntityError(`Account ${accountId} not found`);
    }

    if (!account.isActive) {
      throw new UnprocessableEntityError(`Account ${accountId} is inactive`);
    }

    return {
      id: account.id,
      companyId: account.companyId,
      isActive: account.isActive,
    };
  }

  /**
   * Validate company exists
   */
  async validateCompany(companyId: string): Promise<CompanyDetails> {
    const [company] = await db
      .select()
      .from(companies)
      .where(eq(companies.id, companyId))
      .limit(1);

    if (!company) {
      throw new UnprocessableEntityError(`Company ${companyId} not found`);
    }

    return {
      id: company.id,
    };
  }

  /**
   * Validate cost center exists, is active, and belongs to company
   */
  async validateCostCenter(costCenterId: string, companyId?: string): Promise<CostCenterDetails> {
    const [costCenter] = await db
      .select()
      .from(costCenters)
      .where(eq(costCenters.id, costCenterId))
      .limit(1);

    if (!costCenter) {
      throw new UnprocessableEntityError(`Cost Center ${costCenterId} not found`);
    }

    if (!costCenter.isActive) {
      throw new UnprocessableEntityError(`Cost Center ${costCenterId} is inactive`);
    }

    if (companyId && costCenter.companyId !== companyId) {
      throw new UnprocessableEntityError(`Cost Center ${costCenterId} does not belong to company ${companyId}`);
    }

    return {
      id: costCenter.id,
      companyId: costCenter.companyId,
      isActive: costCenter.isActive,
    };
  }

  /**
   * Validate finance book exists and is active
   */
  async validateFinanceBook(financeBookId: string): Promise<FinanceBookDetails> {
    const [financeBook] = await db
      .select()
      .from(financeBooks)
      .where(eq(financeBooks.id, financeBookId))
      .limit(1);

    if (!financeBook) {
      throw new UnprocessableEntityError(`Finance Book ${financeBookId} not found`);
    }

    if (!financeBook.isActive) {
      throw new UnprocessableEntityError(`Finance Book ${financeBookId} is inactive`);
    }

    return {
      id: financeBook.id,
      isActive: financeBook.isActive,
    };
  }
}

export const accountClosingBalanceValidation = new AccountClosingBalanceValidation();

