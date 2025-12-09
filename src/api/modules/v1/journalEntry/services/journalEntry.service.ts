import { journalEntryRepository } from '../repositories/journalEntry.repository';
import { CreateJournalEntryDto, UpdateJournalEntryDto, JournalEntryResponse } from '../types/journalEntry.types';
import { NotFoundError, ConflictError, UnprocessableEntityError } from '../../../../../shared/utils/errors';
import { calculateDebitCredit, roundTo } from '../../../../../shared/utils/helpers';
import { glEntryService } from '../../../../../core/services/gl-entry.service';
import { accounts as accountsTable } from '../../../../../db/schema';
import { db } from '../../../../../config/database';
import { eq } from 'drizzle-orm';
import { journalEntryValidation } from './journalEntry.validation';
import { journalEntryBusinessLogic } from './journalEntry.businessLogic';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { companies } from '../../../../../db/schema';

export class JournalEntryService {
  async getAllJournalEntries(filters?: {
    companyId?: string;
    voucherType?: string;
    status?: string;
    fromDate?: Date;
    toDate?: Date;
    search?: string;
  }): Promise<JournalEntryResponse[]> {
    const entries = await journalEntryRepository.findAll(filters);
    
    // Fetch accounts for each entry
    const entriesWithAccounts = await Promise.all(
      entries.map(async (entry) => {
        const accounts = await journalEntryRepository.findAccountsByJournalEntryId(entry.id);
        return {
          ...entry,
          accounts,
          isActive: entry.isActive ?? true, // Ensure isActive is included
          totalDebit: parseFloat(entry.totalDebit || '0'),
          totalCredit: parseFloat(entry.totalCredit || '0'),
          difference: parseFloat(entry.difference || '0'),
        };
      })
    );

    return entriesWithAccounts;
  }

  async getJournalEntryById(id: string): Promise<JournalEntryResponse> {
    const entry = await journalEntryRepository.findById(id, false); // Only active entries
    
    if (!entry) {
      throw new NotFoundError('Journal entry not found');
    }

    const accounts = await journalEntryRepository.findAccountsByJournalEntryId(id);

    return {
      ...entry,
      accounts,
      isActive: entry.isActive ?? true, // Ensure isActive is included
      totalDebit: parseFloat(entry.totalDebit || '0'),
      totalCredit: parseFloat(entry.totalCredit || '0'),
      difference: parseFloat(entry.difference || '0'),
    };
  }

  async createJournalEntry(
    data: CreateJournalEntryDto,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<JournalEntryResponse> {
    // Get company currency
    const [company] = await db
      .select({ defaultCurrency: companies.defaultCurrency })
      .from(companies)
      .where(eq(companies.id, data.companyId))
      .limit(1);
    const companyCurrency = company?.defaultCurrency || 'USD';

    // Run all Frappe business logic validations
    await journalEntryValidation.validateJournalEntry(data);

    // Apply Frappe business logic functions
    // 1. Set exchange rates
    data.accounts = await journalEntryBusinessLogic.setExchangeRate(
      data.accounts,
      companyCurrency
    );

    // 2. Set amounts in company currency
    data.accounts = journalEntryBusinessLogic.setAmountsInCompanyCurrency(
      data.accounts,
      companyCurrency,
      data.voucherType,
      data.multiCurrency
    );

    // 3. Set against account
    data.accounts = journalEntryBusinessLogic.setAgainstAccount(
      data.accounts,
      data.voucherType
    );

    // 4. Calculate totals
    const { totalDebit, totalCredit, difference } = journalEntryBusinessLogic.setTotalDebitCredit(data.accounts);

    if (Math.abs(difference) > 0.01) {
      throw new UnprocessableEntityError(
        `Total debit (${totalDebit}) must equal total credit (${totalCredit}). Difference: ${difference}`
      );
    }

    // 5. Create remarks
    const remark = journalEntryBusinessLogic.createRemarks(data, companyCurrency);
    if (remark && !data.remark) {
      data.remark = remark;
    }

    // 6. Get title if not provided
    if (!data.title) {
      data.title = journalEntryBusinessLogic.getTitle(data.accounts);
    }

    // Prepare journal entry data
    const postingDate = new Date(data.postingDate);
    const journalEntryData = {
      namingSeries: data.namingSeries,
      title: data.title,
      voucherType: data.voucherType,
      companyId: data.companyId,
      postingDate: postingDate.toISOString().split('T')[0], // Convert to date string for Drizzle
      financeBook: data.financeBook,
      isSystemGenerated: data.isSystemGenerated || false,
      reversalOf: data.reversalOf,
      totalDebit: roundTo(totalDebit, 2).toString(),
      totalCredit: roundTo(totalCredit, 2).toString(),
      difference: roundTo(difference, 2).toString(),
      multiCurrency: data.multiCurrency || false,
      totalAmountCurrency: data.totalAmountCurrency,
      totalAmount: data.totalAmount?.toString(),
      userRemark: data.userRemark,
      remark: data.remark,
      chequeNo: data.chequeNo,
      chequeDate: data.chequeDate ? new Date(data.chequeDate).toISOString().split('T')[0] : undefined,
      clearanceDate: data.clearanceDate ? new Date(data.clearanceDate).toISOString().split('T')[0] : undefined,
      billNo: data.billNo,
      billDate: data.billDate ? new Date(data.billDate).toISOString().split('T')[0] : undefined,
      dueDate: data.dueDate ? new Date(data.dueDate).toISOString().split('T')[0] : undefined,
      isOpening: data.isOpening || false,
      status: 'Draft',
      isActive: true, // Always active when created
    };

    // Create journal entry first (accounts will be added in repository with journalEntryId)
    const entry = await journalEntryRepository.create(
      journalEntryData,
      data.accounts.map(acc => ({
        accountId: acc.accountId,
        partyType: acc.partyType,
        party: acc.party,
        costCenterId: acc.costCenterId,
        project: acc.project,
        debit: acc.debit ? roundTo(acc.debit, 2).toString() : '0',
        credit: acc.credit ? roundTo(acc.credit, 2).toString() : '0',
        debitInAccountCurrency: acc.debitInAccountCurrency?.toString(),
        creditInAccountCurrency: acc.creditInAccountCurrency?.toString(),
        accountCurrency: acc.accountCurrency,
        exchangeRate: acc.exchangeRate ? roundTo(acc.exchangeRate, 6).toString() : '1',
        referenceType: acc.referenceType,
        referenceName: acc.referenceName,
        referenceDueDate: acc.referenceDueDate ? (typeof acc.referenceDueDate === 'string' ? acc.referenceDueDate : new Date(acc.referenceDueDate).toISOString().split('T')[0]) : undefined,
        referenceDetailNo: acc.referenceDetailNo,
        userRemark: acc.userRemark,
      }))
    );
    const entryAccounts = await journalEntryRepository.findAccountsByJournalEntryId(entry.id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'CREATE',
        entityType: 'JournalEntry',
        entityId: entry.id,
        description: `Created journal entry: ${entry.title || entry.voucherType}`,
        currentData: {
          title: entry.title,
          voucherType: entry.voucherType,
          companyId: entry.companyId,
          postingDate: entry.postingDate,
          totalDebit: entry.totalDebit,
          totalCredit: entry.totalCredit,
          status: entry.status,
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      ...entry,
      accounts: entryAccounts,
      isActive: entry.isActive ?? true, // Ensure isActive is included
      totalDebit: parseFloat(entry.totalDebit || '0'),
      totalCredit: parseFloat(entry.totalCredit || '0'),
      difference: parseFloat(entry.difference || '0'),
    };
  }

  async updateJournalEntry(
    id: string,
    data: UpdateJournalEntryDto,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<JournalEntryResponse> {
    const existingEntry = await journalEntryRepository.findById(id, false); // Only active entries
    
    if (!existingEntry) {
      throw new NotFoundError('Journal entry not found');
    }

    if (!existingEntry.isActive) {
      throw new ConflictError('Cannot update deleted journal entry');
    }

    if (existingEntry.status === 'Submitted') {
      throw new ConflictError('Cannot update submitted journal entry');
    }

    // Store previous data for logging
    const previousData = {
      title: existingEntry.title,
      voucherType: existingEntry.voucherType,
      postingDate: existingEntry.postingDate,
      totalDebit: existingEntry.totalDebit,
      totalCredit: existingEntry.totalCredit,
      difference: existingEntry.difference,
      status: existingEntry.status,
      userRemark: existingEntry.userRemark,
      remark: existingEntry.remark,
      multiCurrency: existingEntry.multiCurrency,
    };

    // Get company currency
    const [company] = await db
      .select({ defaultCurrency: companies.defaultCurrency })
      .from(companies)
      .where(eq(companies.id, data.companyId || existingEntry.companyId))
      .limit(1);
    const companyCurrency = company?.defaultCurrency || 'USD';

    // Prepare update data
    const updateData: any = {};

    // If accounts are being updated, validate and apply business logic
    if (data.accounts && data.accounts.length > 0) {
      // Merge with existing data for validation
      const validationData: CreateJournalEntryDto = {
        voucherType: data.voucherType || existingEntry.voucherType as any,
        companyId: data.companyId || existingEntry.companyId,
        postingDate: data.postingDate || existingEntry.postingDate.toString(),
        multiCurrency: data.multiCurrency !== undefined ? data.multiCurrency : existingEntry.multiCurrency || false,
        accounts: data.accounts,
        ...data,
      };

      // Run all Frappe business logic validations
      await journalEntryValidation.validateJournalEntry(validationData, id);

      // Apply Frappe business logic functions
      // 1. Set exchange rates
      data.accounts = await journalEntryBusinessLogic.setExchangeRate(
        data.accounts,
        companyCurrency
      );

      // 2. Set amounts in company currency
      data.accounts = journalEntryBusinessLogic.setAmountsInCompanyCurrency(
        data.accounts,
        companyCurrency,
        data.voucherType || existingEntry.voucherType,
        data.multiCurrency !== undefined ? data.multiCurrency : existingEntry.multiCurrency || false
      );

      // 3. Set against account
      data.accounts = journalEntryBusinessLogic.setAgainstAccount(
        data.accounts,
        data.voucherType || existingEntry.voucherType
      );

      // 4. Calculate totals
      const { totalDebit, totalCredit, difference } = journalEntryBusinessLogic.setTotalDebitCredit(data.accounts);
      updateData.totalDebit = roundTo(totalDebit, 2).toString();
      updateData.totalCredit = roundTo(totalCredit, 2).toString();
      updateData.difference = roundTo(difference, 2).toString();

      // 5. Create remarks if user remark changed
      if (data.userRemark !== undefined || data.chequeNo !== undefined) {
        const remark = journalEntryBusinessLogic.createRemarks(validationData, companyCurrency);
        if (remark) {
          updateData.remark = remark;
        }
      }

      // 6. Update title if needed
      if (!data.title && data.accounts.length > 0) {
        updateData.title = journalEntryBusinessLogic.getTitle(data.accounts);
      }
    }
    if (data.title !== undefined) updateData.title = data.title;
    if (data.voucherType !== undefined) updateData.voucherType = data.voucherType;
    if (data.postingDate !== undefined) updateData.postingDate = new Date(data.postingDate).toISOString().split('T')[0];
    if (data.financeBook !== undefined) updateData.financeBook = data.financeBook;
    if (data.userRemark !== undefined) updateData.userRemark = data.userRemark;
    if (data.remark !== undefined) updateData.remark = data.remark;
    if (data.totalDebit !== undefined) updateData.totalDebit = roundTo(data.totalDebit, 2).toString();
    if (data.totalCredit !== undefined) updateData.totalCredit = roundTo(data.totalCredit, 2).toString();
    if (data.difference !== undefined) updateData.difference = roundTo(data.difference, 2).toString();

    // If accounts are being updated, validate them
    if (data.accounts && data.accounts.length > 0) {
      // Validate accounts exist
      for (const account of data.accounts) {
        const accountExists = await db
          .select()
          .from(accountsTable)
          .where(eq(accountsTable.id, account.accountId))
          .limit(1);

        if (!accountExists[0]) {
          throw new NotFoundError(`Account ${account.accountId} not found`);
        }
      }

      // Calculate totals
      const { totalDebit, totalCredit, difference, isBalanced } = calculateDebitCredit(
        data.accounts.map(acc => ({
          debit: acc.debit || 0,
          credit: acc.credit || 0,
        }))
      );

      if (!isBalanced) {
        throw new UnprocessableEntityError(
          `Total debit (${totalDebit}) must equal total credit (${totalCredit}). Difference: ${difference}`
        );
      }

      // Update accounts
      const accountsData = data.accounts.map(acc => ({
        journalEntryId: id, // Required for NewJournalEntryAccount
        accountId: acc.accountId,
        partyType: acc.partyType,
        party: acc.party,
        costCenterId: acc.costCenterId,
        project: acc.project,
        debit: acc.debit ? roundTo(acc.debit, 2).toString() : '0',
        credit: acc.credit ? roundTo(acc.credit, 2).toString() : '0',
        debitInAccountCurrency: acc.debitInAccountCurrency?.toString(),
        creditInAccountCurrency: acc.creditInAccountCurrency?.toString(),
        accountCurrency: acc.accountCurrency,
        exchangeRate: acc.exchangeRate ? roundTo(acc.exchangeRate, 6).toString() : '1',
        referenceType: acc.referenceType,
        referenceName: acc.referenceName,
        referenceDueDate: acc.referenceDueDate ? (typeof acc.referenceDueDate === 'string' ? acc.referenceDueDate : new Date(acc.referenceDueDate).toISOString().split('T')[0]) : undefined,
        referenceDetailNo: acc.referenceDetailNo,
        userRemark: acc.userRemark,
      }));

      await journalEntryRepository.updateAccounts(id, accountsData);

      // Update totals in journal entry
      updateData.totalDebit = roundTo(totalDebit, 2).toString();
      updateData.totalCredit = roundTo(totalCredit, 2).toString();
      updateData.difference = roundTo(difference, 2).toString();
    }

    const updatedEntry = await journalEntryRepository.update(id, updateData);
    const entryAccounts = await journalEntryRepository.findAccountsByJournalEntryId(id);

    // Prepare current data for logging
    const currentData = {
      title: updatedEntry.title,
      voucherType: updatedEntry.voucherType,
      postingDate: updatedEntry.postingDate,
      totalDebit: updatedEntry.totalDebit,
      totalCredit: updatedEntry.totalCredit,
      difference: updatedEntry.difference,
      status: updatedEntry.status,
      userRemark: updatedEntry.userRemark,
      remark: updatedEntry.remark,
      multiCurrency: updatedEntry.multiCurrency,
    };

    // Log activity with previous and current data
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'JournalEntry',
        id,
        previousData,
        currentData,
        `Updated journal entry: ${updatedEntry.title || updatedEntry.voucherType}`,
        undefined,
        ipAddress,
        userAgent
      );
    }

    return {
      ...updatedEntry,
      accounts: entryAccounts,
      isActive: updatedEntry.isActive ?? true,
      totalDebit: parseFloat(updatedEntry.totalDebit || '0'),
      totalCredit: parseFloat(updatedEntry.totalCredit || '0'),
      difference: parseFloat(updatedEntry.difference || '0'),
    };
  }

  async deleteJournalEntry(
    id: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<JournalEntryResponse> {
    const entry = await journalEntryRepository.findById(id, true); // Include inactive to check if already deleted
    
    if (!entry) {
      throw new NotFoundError('Journal entry not found');
    }

    if (!entry.isActive) {
      throw new ConflictError('Journal entry is already deleted');
    }

    if (entry.status === 'Submitted') {
      throw new ConflictError('Cannot delete submitted journal entry. Cancel it first.');
    }

    // Store previous data for logging
    const previousData = {
      title: entry.title,
      voucherType: entry.voucherType,
      status: entry.status,
      isActive: entry.isActive,
    };

    // Soft delete: Set isActive to false
    const updatedEntry = await journalEntryRepository.delete(id);
    const entryAccounts = await journalEntryRepository.findAccountsByJournalEntryId(id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'DELETE',
        entityType: 'JournalEntry',
        entityId: id,
        description: `Deleted journal entry: ${entry.title || entry.voucherType}`,
        previousData,
        currentData: { ...previousData, isActive: false },
        ipAddress,
        userAgent,
      });
    }

    return {
      ...updatedEntry,
      accounts: entryAccounts,
      isActive: updatedEntry.isActive ?? false, // Deleted entries have isActive = false
      totalDebit: parseFloat(updatedEntry.totalDebit || '0'),
      totalCredit: parseFloat(updatedEntry.totalCredit || '0'),
      difference: parseFloat(updatedEntry.difference || '0'),
    };
  }

  async submitJournalEntry(
    id: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<JournalEntryResponse> {
    const entry = await journalEntryRepository.findById(id, false); // Only active entries
    
    if (!entry) {
      throw new NotFoundError('Journal entry not found');
    }

    if (!entry.isActive) {
      throw new ConflictError('Cannot submit deleted journal entry');
    }

    if (entry.status === 'Submitted') {
      throw new ConflictError('Journal entry is already submitted');
    }

    if (entry.status === 'Cancelled') {
      throw new ConflictError('Cannot submit cancelled journal entry');
    }

    // Validate balance
    const entryAccounts = await journalEntryRepository.findAccountsByJournalEntryId(id);
    const { isBalanced, totalDebit, totalCredit } = calculateDebitCredit(
      entryAccounts.map(acc => ({
        debit: parseFloat(acc.debit || '0'),
        credit: parseFloat(acc.credit || '0'),
      }))
    );

    if (!isBalanced) {
      throw new UnprocessableEntityError(
        `Journal entry is not balanced. Total debit: ${totalDebit}, Total credit: ${totalCredit}`
      );
    }

    // Store previous data for logging
    const previousData = {
      status: entry.status,
      totalDebit: entry.totalDebit,
      totalCredit: entry.totalCredit,
    };

    // Submit journal entry
    const submittedEntry = await journalEntryRepository.submit(id);

    // Create GL entries
    await this.createGLEntries(id, entryAccounts);

    const updatedAccounts = await journalEntryRepository.findAccountsByJournalEntryId(id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'SUBMIT',
        entityType: 'JournalEntry',
        entityId: id,
        description: `Submitted journal entry: ${submittedEntry.title || submittedEntry.voucherType}`,
        previousData,
        currentData: {
          status: submittedEntry.status,
          totalDebit: submittedEntry.totalDebit,
          totalCredit: submittedEntry.totalCredit,
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      ...submittedEntry,
      accounts: updatedAccounts,
      isActive: submittedEntry.isActive ?? true,
      totalDebit: parseFloat(submittedEntry.totalDebit || '0'),
      totalCredit: parseFloat(submittedEntry.totalCredit || '0'),
      difference: parseFloat(submittedEntry.difference || '0'),
    };
  }

  async cancelJournalEntry(
    id: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<JournalEntryResponse> {
    const entry = await journalEntryRepository.findById(id, false); // Only active entries
    
    if (!entry) {
      throw new NotFoundError('Journal entry not found');
    }

    if (!entry.isActive) {
      throw new ConflictError('Cannot cancel deleted journal entry');
    }

    if (entry.status !== 'Submitted') {
      throw new ConflictError('Only submitted journal entries can be cancelled');
    }

    // Store previous data for logging
    const previousData = {
      status: entry.status,
      totalDebit: entry.totalDebit,
      totalCredit: entry.totalCredit,
    };

    // Cancel GL entries (mark as cancelled)
    await glEntryService.cancelGLEntries('Journal Entry', entry.id);

    // Cancel journal entry
    const cancelledEntry = await journalEntryRepository.cancel(id);

    const updatedAccounts = await journalEntryRepository.findAccountsByJournalEntryId(id);

    // Log activity
    if (userId) {
      await activityLogger.logActivity({
        userId,
        action: 'CANCEL',
        entityType: 'JournalEntry',
        entityId: id,
        description: `Cancelled journal entry: ${cancelledEntry.title || cancelledEntry.voucherType}`,
        previousData,
        currentData: {
          status: cancelledEntry.status,
          totalDebit: cancelledEntry.totalDebit,
          totalCredit: cancelledEntry.totalCredit,
        },
        ipAddress,
        userAgent,
      });
    }

    return {
      ...cancelledEntry,
      accounts: updatedAccounts,
      isActive: cancelledEntry.isActive ?? true,
      totalDebit: parseFloat(cancelledEntry.totalDebit || '0'),
      totalCredit: parseFloat(cancelledEntry.totalCredit || '0'),
      difference: parseFloat(cancelledEntry.difference || '0'),
    };
  }

  private async createGLEntries(journalEntryId: string, entryAccounts: any[]): Promise<void> {
    const entry = await journalEntryRepository.findById(journalEntryId, true); // Include inactive for GL entry creation
    if (!entry) return;

    // Handle postingDate - it's stored as date string in DB
    const postingDateStr = entry.postingDate as string;
    const postingDate = new Date(postingDateStr);

    const glEntries = entryAccounts.map(acc => ({
      companyId: entry.companyId,
      postingDate: postingDateStr,
      accountId: acc.accountId,
      partyType: acc.partyType,
      party: acc.party,
      costCenterId: acc.costCenterId,
      project: acc.project,
      fiscalYear: postingDate.getFullYear().toString(),
      voucherType: 'Journal Entry',
      voucherNo: entry.id,
      accountCurrency: acc.accountCurrency || 'USD',
      debit: acc.debit || '0',
      credit: acc.credit || '0',
      debitInAccountCurrency: acc.debitInAccountCurrency || acc.debit || '0',
      creditInAccountCurrency: acc.creditInAccountCurrency || acc.credit || '0',
      remarks: acc.userRemark || entry.remark || null,
      isCancelled: false,
    }));

    await glEntryService.createGLEntries(glEntries);
  }
}

export const journalEntryService = new JournalEntryService();

