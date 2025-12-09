import { accountClosingBalanceRepository } from '../repositories/accountClosingBalance.repository';
import {
  CreateAccountClosingBalanceDto,
  UpdateAccountClosingBalanceDto,
  AccountClosingBalanceResponse,
  GetAccountClosingBalancesQuery,
} from '../types/accountClosingBalance.types';
import { NotFoundError } from '../../../../../shared/utils/errors';
import { accountClosingBalanceValidation } from './accountClosingBalance.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { accountClosingBalanceBusinessLogic } from './accountClosingBalance.businessLogic';

export class AccountClosingBalanceService {
  /**
   * Get all account closing balances with filters
   */
  async getAllAccountClosingBalances(filters?: GetAccountClosingBalancesQuery): Promise<{
    data: AccountClosingBalanceResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await accountClosingBalanceRepository.findAll(filters);
    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  /**
   * Get account closing balance by ID
   */
  async getAccountClosingBalanceById(id: string): Promise<AccountClosingBalanceResponse> {
    const closingBalance = await accountClosingBalanceRepository.findById(id);
    if (!closingBalance) {
      throw new NotFoundError(`Account Closing Balance ${id} not found`);
    }
    return closingBalance;
  }

  /**
   * Create account closing balance
   */
  async createAccountClosingBalance(
    data: CreateAccountClosingBalanceDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<AccountClosingBalanceResponse> {
    // Validate closing balance data
    await accountClosingBalanceValidation.validateAccountClosingBalance(data);

    // Create closing balance
    const closingBalance = await accountClosingBalanceRepository.create({
      closingDate: data.closingDate,
      accountId: data.accountId,
      costCenterId: data.costCenterId || null,
      debit: data.debit || '0',
      credit: data.credit || '0',
      accountCurrency: data.accountCurrency || null,
      debitInAccountCurrency: data.debitInAccountCurrency || null,
      creditInAccountCurrency: data.creditInAccountCurrency || null,
      project: data.project || null,
      companyId: data.companyId,
      financeBookId: data.financeBookId || null,
      periodClosingVoucher: data.periodClosingVoucher || null,
      isPeriodClosingVoucherEntry: data.isPeriodClosingVoucherEntry || false,
      reportingCurrencyExchangeRate: data.reportingCurrencyExchangeRate || null,
      debitInReportingCurrency: data.debitInReportingCurrency || null,
      creditInReportingCurrency: data.creditInReportingCurrency || null,
      isActive: true,
      createdBy: userId,
      updatedBy: userId,
    });

    // Log activity
    if (userId) {
      await activityLogger.logCreate(
        userId,
        'Account Closing Balance',
        closingBalance.id,
        `Created Account Closing Balance for account ${data.accountId} on ${data.closingDate}`,
        { ...data }
      );
    }

    return closingBalance;
  }

  /**
   * Update account closing balance
   */
  async updateAccountClosingBalance(
    id: string,
    data: UpdateAccountClosingBalanceDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<AccountClosingBalanceResponse> {
    // Check if closing balance exists
    const existing = await accountClosingBalanceRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Account Closing Balance ${id} not found`);
    }

    // Validate closing balance data
    await accountClosingBalanceValidation.validateAccountClosingBalance({
      ...data,
      accountId: data.accountId || existing.accountId,
      companyId: data.companyId || existing.companyId,
    });

    // Get previous data for activity log
    const previousData = { ...existing };

    // Update closing balance
    const closingBalance = await accountClosingBalanceRepository.update(id, {
      closingDate: data.closingDate,
      accountId: data.accountId,
      costCenterId: data.costCenterId,
      debit: data.debit,
      credit: data.credit,
      accountCurrency: data.accountCurrency,
      debitInAccountCurrency: data.debitInAccountCurrency,
      creditInAccountCurrency: data.creditInAccountCurrency,
      project: data.project,
      companyId: data.companyId,
      financeBookId: data.financeBookId,
      periodClosingVoucher: data.periodClosingVoucher,
      isPeriodClosingVoucherEntry: data.isPeriodClosingVoucherEntry,
      reportingCurrencyExchangeRate: data.reportingCurrencyExchangeRate,
      debitInReportingCurrency: data.debitInReportingCurrency,
      creditInReportingCurrency: data.creditInReportingCurrency,
      updatedBy: userId,
    });

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Account Closing Balance',
        closingBalance.id,
        previousData,
        closingBalance,
        `Updated Account Closing Balance for account ${closingBalance.accountId}`,
        data,
        _ipAddress,
        _userAgent
      );
    }

    return closingBalance;
  }

  /**
   * Calculate closing balance
   * Uses business logic to calculate closing balance
   */
  calculateClosingBalance(
    openingBalance: number,
    totalDebit: number,
    totalCredit: number
  ): number {
    return accountClosingBalanceBusinessLogic.calculateClosingBalance(openingBalance, totalDebit, totalCredit);
  }

  /**
   * Validate closing date
   * Uses business logic to validate closing date
   */
  validateClosingDate(
    closingDate: string,
    fiscalYearEndDate: string
  ): boolean {
    return accountClosingBalanceBusinessLogic.validateClosingDate(closingDate, fiscalYearEndDate);
  }

  /**
   * Delete account closing balance (soft delete)
   */
  async deleteAccountClosingBalance(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ id: string; accountId: string; closingDate: string }> {
    // Check if closing balance exists
    const closingBalance = await accountClosingBalanceRepository.findById(id);
    if (!closingBalance) {
      throw new NotFoundError(`Account Closing Balance ${id} not found`);
    }

    // Soft delete closing balance
    await accountClosingBalanceRepository.delete(id);

    // Log activity
    if (userId) {
      await activityLogger.logDelete(
        userId,
        'Account Closing Balance',
        closingBalance.id,
        `Deleted Account Closing Balance for account ${closingBalance.accountId} on ${closingBalance.closingDate}`,
        closingBalance
      );
    }

    return {
      id: closingBalance.id,
      accountId: closingBalance.accountId,
      closingDate: closingBalance.closingDate,
    };
  }
}

export const accountClosingBalanceService = new AccountClosingBalanceService();

