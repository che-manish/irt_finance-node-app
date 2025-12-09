import { bankAccountRepository } from '../repositories/bankAccount.repository';
import { CreateBankAccountDto, UpdateBankAccountDto, BankAccountResponse, GetBankAccountsQuery } from '../types/bankAccount.types';
import { NotFoundError } from '../../../../../shared/utils/errors';
import { bankAccountValidation } from './bankAccount.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { db } from '../../../../../config/database';
import { bankAccounts } from '../../../../../db/schema';
import { eq, and, ne } from 'drizzle-orm';
import { bankAccountBusinessLogic } from './bankAccount.businessLogic';

export class BankAccountService {
  /**
   * Get all bank accounts with filters
   */
  async getAllBankAccounts(filters?: GetBankAccountsQuery): Promise<{
    data: BankAccountResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await bankAccountRepository.findAll(filters);
    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  /**
   * Get bank account by ID
   */
  async getBankAccountById(id: string): Promise<BankAccountResponse> {
    const bankAccount = await bankAccountRepository.findById(id);
    if (!bankAccount) {
      throw new NotFoundError(`Bank Account ${id} not found`);
    }
    return bankAccount;
  }

  /**
   * Get party bank account
   */
  async getPartyBankAccount(partyType: string, party: string): Promise<BankAccountResponse | null> {
    const accounts = await bankAccountRepository.findByParty(partyType, party);
    const defaultAccount = accounts.find(acc => acc.isDefault && acc.isActive);
    return defaultAccount || null;
  }

  /**
   * Get default company bank account
   */
  async getDefaultCompanyBankAccount(companyId: string): Promise<BankAccountResponse | null> {
    return bankAccountRepository.getDefaultCompanyAccount(companyId);
  }

  /**
   * Create bank account
   */
  async createBankAccount(
    data: CreateBankAccountDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<BankAccountResponse> {
    // Validate bank account data
    await bankAccountValidation.validateBankAccount(data);

    // Create bank account
    const bankAccount = await bankAccountRepository.create({
      accountName: data.accountName,
      accountId: data.accountId,
      bank: data.bank,
      accountType: data.accountType,
      accountSubtype: data.accountSubtype,
      isActive: data.isActive !== undefined ? data.isActive : true,
      isDefault: data.isDefault || false,
      isCompanyAccount: data.isCompanyAccount || false,
      companyId: data.companyId,
      partyType: data.partyType,
      party: data.party,
      iban: data.iban,
      branchCode: data.branchCode,
      bankAccountNo: data.bankAccountNo,
      integrationId: data.integrationId,
      lastIntegrationDate: data.lastIntegrationDate ? new Date(data.lastIntegrationDate) : undefined,
      mask: data.mask,
      createdBy: userId,
      updatedBy: userId,
    });

    // Update default bank account (replicate Frappe's update_default_bank_account)
    if (bankAccount.isDefault && bankAccount.isActive) {
      await this.updateDefaultBankAccount(bankAccount);
    }

    // Log activity
    if (userId) {
      await activityLogger.logCreate(
        userId,
        'Bank Account',
        bankAccount.id,
        `Created Bank Account: ${bankAccount.accountName}`,
        { ...data }
      );
    }

    return bankAccount;
  }

  /**
   * Update bank account
   */
  async updateBankAccount(
    id: string,
    data: UpdateBankAccountDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<BankAccountResponse> {
    // Check if bank account exists
    const existing = await bankAccountRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Bank Account ${id} not found`);
    }

    // Validate bank account data
    await bankAccountValidation.validateBankAccount(data, id);

    // Get previous data for activity log
    const previousData = { ...existing };

    // Update bank account
    const bankAccount = await bankAccountRepository.update(id, {
      ...data,
      lastIntegrationDate: data.lastIntegrationDate ? new Date(data.lastIntegrationDate) : undefined,
      updatedBy: userId,
    });

    // Update default bank account if needed
    if (bankAccount.isDefault && bankAccount.isActive) {
      await this.updateDefaultBankAccount(bankAccount);
    }

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Bank Account',
        bankAccount.id,
        previousData,
        bankAccount,
        `Updated Bank Account: ${bankAccount.accountName}`,
        data,
        _ipAddress,
        _userAgent
      );
    }

    return bankAccount;
  }

  /**
   * Delete bank account (soft delete)
   */
  async deleteBankAccount(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ id: string; accountName: string; isActive: boolean }> {
    // Check if bank account exists
    const bankAccount = await bankAccountRepository.findById(id);
    if (!bankAccount) {
      throw new NotFoundError(`Bank Account ${id} not found`);
    }

    // Soft delete (set isActive=false)
    await bankAccountRepository.delete(id);
    const updated = await bankAccountRepository.findById(id);

    // Log activity
    if (userId) {
      await activityLogger.logDelete(
        userId,
        'Bank Account',
        bankAccount.id,
        `Deleted Bank Account: ${bankAccount.accountName}`,
        bankAccount
      );
    }

    return {
      id: bankAccount.id,
      accountName: bankAccount.accountName,
      isActive: updated?.isActive || false,
    };
  }

  /**
   * Validate account type for bank account
   * Uses business logic to validate account type
   */
  validateAccountType(
    accountType: string
  ): boolean {
    return bankAccountBusinessLogic.validateAccountType(accountType);
  }

  /**
   * Replicate Frappe's update_default_bank_account()
   * Unsets is_default for other bank accounts with same criteria
   */
  private async updateDefaultBankAccount(bankAccount: BankAccountResponse): Promise<void> {
    const conditions = [];

    if (bankAccount.partyType) {
      conditions.push(eq(bankAccounts.partyType, bankAccount.partyType));
    }
    if (bankAccount.party) {
      conditions.push(eq(bankAccounts.party, bankAccount.party));
    }
    if (bankAccount.isCompanyAccount) {
      conditions.push(eq(bankAccounts.isCompanyAccount, bankAccount.isCompanyAccount));
    }
    if (bankAccount.companyId) {
      conditions.push(eq(bankAccounts.companyId, bankAccount.companyId));
    }

    // Unset is_default for other accounts with same criteria
    conditions.push(eq(bankAccounts.isDefault, true));
    conditions.push(eq(bankAccounts.isActive, true));
    conditions.push(ne(bankAccounts.id, bankAccount.id));

    await db
      .update(bankAccounts)
      .set({ isDefault: false, updatedAt: new Date() })
      .where(and(...conditions));
  }
}

export const bankAccountService = new BankAccountService();

