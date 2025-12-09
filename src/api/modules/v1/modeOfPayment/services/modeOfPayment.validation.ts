import { CreateModeOfPaymentDto, UpdateModeOfPaymentDto } from '../types/modeOfPayment.types';
import { UnprocessableEntityError, ConflictError } from '../../../../../shared/utils/errors';
import { modeOfPaymentRepository } from '../repositories/modeOfPayment.repository';
import { accounts, companies } from '../../../../../db/schema';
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

export class ModeOfPaymentValidation {
  /**
   * Main validation method - validates all Frappe business rules
   * Replicates Frappe's validate() method order
   */
  async validateModeOfPayment(
    data: CreateModeOfPaymentDto | UpdateModeOfPaymentDto,
    _modeOfPaymentId?: string
  ): Promise<void> {
    // Replicate Frappe's validate() method order
    await this.validateAccounts(data);
    this.validateRepeatingCompanies(data);
    // validate_pos_mode_of_payment() - skipped as POS Profile not implemented yet
  }

  /**
   * Replicate Frappe's validate_accounts()
   */
  private async validateAccounts(data: CreateModeOfPaymentDto | UpdateModeOfPaymentDto): Promise<void> {
    if (!data.accounts || data.accounts.length === 0) {
      return;
    }

    for (const accountEntry of data.accounts) {
      // Validate account exists
      const account = await this.getAccountDetails(accountEntry.defaultAccountId);
      if (!account) {
        throw new UnprocessableEntityError(`Account ${accountEntry.defaultAccountId} not found`);
      }

      if (!account.isActive) {
        throw new UnprocessableEntityError(`Account ${accountEntry.defaultAccountId} is inactive`);
      }

      // Validate account belongs to company
      if (account.companyId !== accountEntry.companyId) {
        throw new UnprocessableEntityError(
          `Account ${accountEntry.defaultAccountId} does not match with Company ${accountEntry.companyId} in Mode of Payment`
        );
      }

      // Validate company exists
      const company = await this.getCompanyDetails(accountEntry.companyId);
      if (!company) {
        throw new UnprocessableEntityError(`Company ${accountEntry.companyId} not found`);
      }
    }
  }

  /**
   * Replicate Frappe's validate_repeating_companies()
   */
  private validateRepeatingCompanies(data: CreateModeOfPaymentDto | UpdateModeOfPaymentDto): void {
    if (!data.accounts || data.accounts.length === 0) {
      return;
    }

    const companyIds = data.accounts.map((acc) => acc.companyId);
    const uniqueCompanyIds = new Set(companyIds);

    if (companyIds.length !== uniqueCompanyIds.size) {
      throw new UnprocessableEntityError('Same Company is entered more than once');
    }
  }

  /**
   * Validate unique mode of payment name
   */
  async validateUniqueName(modeOfPaymentName: string, excludeId?: string): Promise<void> {
    const existing = await modeOfPaymentRepository.findByName(modeOfPaymentName, excludeId);
    if (existing) {
      throw new ConflictError(`Mode of Payment with name "${modeOfPaymentName}" already exists`);
    }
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
    };
  }

  /**
   * Get company details
   */
  private async getCompanyDetails(companyId: string): Promise<CompanyDetails | null> {
    const [company] = await db
      .select()
      .from(companies)
      .where(eq(companies.id, companyId))
      .limit(1);

    if (!company) {
      return null;
    }

    return {
      id: company.id,
    };
  }
}

export const modeOfPaymentValidation = new ModeOfPaymentValidation();

