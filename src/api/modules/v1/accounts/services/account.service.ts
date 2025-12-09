import { accountRepository } from '../repositories/account.repository';
import { CreateAccountDto, UpdateAccountDto, AccountResponse } from '../types/account.types';
import { NotFoundError, ConflictError } from '../../../../../shared/utils/errors';
import { accountValidation } from './account.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { accountBusinessLogic } from './account.businessLogic';

export class AccountService {
  async getAllAccounts(filters?: {
    companyId?: string;
    rootType?: string;
    isGroup?: boolean;
    search?: string;
  }): Promise<AccountResponse[]> {
    return accountRepository.findAll(filters);
  }

  async getAccountById(id: string): Promise<AccountResponse> {
    const account = await accountRepository.findById(id);
    
    if (!account) {
      throw new NotFoundError('Account not found');
    }

    const balance = await accountRepository.getAccountBalance(id);
    
    return {
      ...account,
      balance,
    };
  }

  async getAccountTree(companyId: string, rootType?: string): Promise<AccountResponse[]> {
    const allAccounts = await accountRepository.findByCompanyId(companyId);
    
    // Filter by root type if provided
    const filteredAccounts = rootType
      ? allAccounts.filter(acc => acc.rootType === rootType)
      : allAccounts;

    // Build tree structure
    const accountMap = new Map<string, AccountResponse>();
    const rootAccounts: AccountResponse[] = [];

    // First pass: create map of all accounts
    filteredAccounts.forEach(account => {
      accountMap.set(account.id, {
        ...account,
        balance: 0,
        children: [],
      });
    });

    // Second pass: build tree
    filteredAccounts.forEach(account => {
      const accountNode = accountMap.get(account.id)!;
      
      if (account.parentAccountId && accountMap.has(account.parentAccountId)) {
        const parent = accountMap.get(account.parentAccountId)!;
        if (!parent.children) {
          parent.children = [];
        }
        parent.children.push(accountNode);
      } else {
        rootAccounts.push(accountNode);
      }
    });

    return rootAccounts;
  }

  async createAccount(data: CreateAccountDto, userId?: string, ipAddress?: string, userAgent?: string): Promise<AccountResponse> {
    // Run all Frappe business logic validations
    await accountValidation.validateAccount(data);

    const account = await accountRepository.create({
      accountName: data.accountName,
      accountNumber: data.accountNumber,
      isGroup: data.isGroup || false,
      companyId: data.companyId,
      rootType: data.rootType,
      reportType: data.reportType,
      accountCurrency: data.accountCurrency || 'USD',
      parentAccountId: data.parentAccountId,
      accountCategory: data.accountCategory,
      accountType: data.accountType,
      taxRate: data.taxRate?.toString(),
      freezeAccount: data.freezeAccount || false,
      balanceMustBe: data.balanceMustBe,
      isActive: data.isActive !== undefined ? data.isActive : true,
    });

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'CREATE',
        entityType: 'Account',
        entityId: account.id,
        description: `Created account: ${account.accountName}`,
        currentData: {
          accountName: account.accountName,
          accountNumber: account.accountNumber,
          isGroup: account.isGroup,
          rootType: account.rootType,
          reportType: account.reportType,
          accountType: account.accountType,
          accountCurrency: account.accountCurrency,
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      ...account,
      balance: 0,
    };
  }

  async updateAccount(
    id: string, 
    data: UpdateAccountDto, 
    userId?: string, 
    ipAddress?: string, 
    userAgent?: string
  ): Promise<AccountResponse> {
    const existingAccount = await accountRepository.findById(id, true);
    
    if (!existingAccount) {
      throw new NotFoundError('Account not found');
    }

    // Store previous data for logging
    const previousData = {
      accountName: existingAccount.accountName,
      accountNumber: existingAccount.accountNumber,
      isGroup: existingAccount.isGroup,
      rootType: existingAccount.rootType,
      reportType: existingAccount.reportType,
      accountType: existingAccount.accountType,
      accountCurrency: existingAccount.accountCurrency,
      parentAccountId: existingAccount.parentAccountId,
      accountCategory: existingAccount.accountCategory,
      taxRate: existingAccount.taxRate,
      freezeAccount: existingAccount.freezeAccount,
      balanceMustBe: existingAccount.balanceMustBe,
      isActive: existingAccount.isActive,
    };

    // Validate root details if parent is being removed
    if (data.parentAccountId === null && existingAccount.parentAccountId) {
      await accountValidation.validateRootDetails(id, null);
    }

    // Run all Frappe business logic validations
    await accountValidation.validateAccount(data, id, {
      id: existingAccount.id,
      accountName: existingAccount.accountName,
      isGroup: existingAccount.isGroup,
      companyId: existingAccount.companyId,
      rootType: existingAccount.rootType,
      reportType: existingAccount.reportType,
      accountType: existingAccount.accountType,
      accountCurrency: existingAccount.accountCurrency,
      parentAccountId: existingAccount.parentAccountId,
      isActive: existingAccount.isActive,
    });

    const updateData: any = { ...data };
    if (data.taxRate !== undefined) {
      updateData.taxRate = data.taxRate.toString();
    }
    if (data.isGroup !== undefined) {
      updateData.isGroup = data.isGroup === true;
    }
    const updatedAccount = await accountRepository.update(id, updateData);

    // Prepare current data for logging (merge previous with updates)
    const currentData = {
      ...previousData,
      ...(data.accountName !== undefined && { accountName: updatedAccount.accountName }),
      ...(data.accountNumber !== undefined && { accountNumber: updatedAccount.accountNumber }),
      ...(data.isGroup !== undefined && { isGroup: updatedAccount.isGroup }),
      ...(data.rootType !== undefined && { rootType: updatedAccount.rootType }),
      ...(data.reportType !== undefined && { reportType: updatedAccount.reportType }),
      ...(data.accountType !== undefined && { accountType: updatedAccount.accountType }),
      ...(data.accountCurrency !== undefined && { accountCurrency: updatedAccount.accountCurrency }),
      ...(data.parentAccountId !== undefined && { parentAccountId: updatedAccount.parentAccountId }),
      ...(data.accountCategory !== undefined && { accountCategory: updatedAccount.accountCategory }),
      ...(data.taxRate !== undefined && { taxRate: updatedAccount.taxRate }),
      ...(data.freezeAccount !== undefined && { freezeAccount: updatedAccount.freezeAccount }),
      ...(data.balanceMustBe !== undefined && { balanceMustBe: updatedAccount.balanceMustBe }),
      ...(data.isActive !== undefined && { isActive: updatedAccount.isActive }),
    };

    // Log activity with previous and current data
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Account',
        id,
        previousData,
        currentData,
        `Updated account: ${updatedAccount.accountName}`,
        undefined,
        ipAddress,
        userAgent
      );
    }

    const balance = await accountRepository.getAccountBalance(id);

    return {
      ...updatedAccount,
      balance,
    };
  }

  /**
   * Update account balance
   * Uses business logic to calculate new balance
   */
  updateAccountBalance(
    currentBalance: number,
    debit: number,
    credit: number
  ): number {
    return accountBusinessLogic.updateAccountBalance(currentBalance, debit, credit);
  }

  /**
   * Validate account type
   * Uses business logic to validate account type
   */
  validateAccountType(
    accountType: string,
    rootType: string
  ): boolean {
    return accountBusinessLogic.validateAccountType(accountType, rootType);
  }

  async deleteAccount(
    id: string, 
    userId?: string, 
    ipAddress?: string, 
    userAgent?: string
  ): Promise<AccountResponse> {
    const account = await accountRepository.findById(id, true); // Include disabled accounts
    
    if (!account) {
      throw new NotFoundError('Account not found');
    }

    if (!account.isActive) {
      throw new ConflictError('Account is already inactive');
    }

    // Store previous data for logging
    const previousData = {
      accountName: account.accountName,
      accountNumber: account.accountNumber,
      isGroup: account.isGroup,
      rootType: account.rootType,
      reportType: account.reportType,
      accountType: account.accountType,
      accountCurrency: account.accountCurrency,
      parentAccountId: account.parentAccountId,
      accountCategory: account.accountCategory,
      taxRate: account.taxRate,
      freezeAccount: account.freezeAccount,
      balanceMustBe: account.balanceMustBe,
      isActive: account.isActive,
    };

    // Check if account has transactions (Frappe prevents deletion if GL entries exist)
    const hasTransactions = await accountRepository.checkIfAccountHasTransactions(id);
    if (hasTransactions) {
      throw new ConflictError('Account with existing transaction cannot be deleted');
    }

    // Check if account has children
    const children = await accountRepository.findByParentId(id, true);
    if (children.length > 0) {
      throw new ConflictError('Account with child nodes cannot be deleted');
    }

    // Soft delete: Set isActive to false instead of actually deleting
    const updatedAccount = await accountRepository.update(id, {
      isActive: false,
    });

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'DELETE',
        entityType: 'Account',
        entityId: id,
        description: `Deleted (inactive) account: ${account.accountName}`,
        previousData,
        currentData: { ...previousData, isActive: false },
        ipAddress,
        userAgent,
      });
    }

    const balance = await accountRepository.getAccountBalance(id);

    return {
      ...updatedAccount,
      balance,
    };
  }
}

export const accountService = new AccountService();

