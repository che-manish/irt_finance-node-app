import { bankReconciliationRepository } from '../repositories/bankReconciliation.repository';
import { CreateBankReconciliationDto, UpdateBankReconciliationDto, BankReconciliationResponse, GetBankReconciliationsQuery } from '../types/bankReconciliation.types';
import { NotFoundError, ConflictError } from '../../../../../shared/utils/errors';
import { bankReconciliationValidation } from './bankReconciliation.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { roundTo } from '../../../../../shared/utils/helpers';
import { NewBankReconciliationEntry } from '../../../../../db/schema';
import { bankReconciliationBusinessLogic } from './bankReconciliation.businessLogic';

export class BankReconciliationService {
  /**
   * Get all bank reconciliations with filters
   */
  async getAllBankReconciliations(filters?: GetBankReconciliationsQuery): Promise<{
    data: BankReconciliationResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await bankReconciliationRepository.findAll(filters);
    
    // Get entries for each reconciliation
    const dataWithEntries = await Promise.all(
      result.data.map(async (reconciliation) => {
        const entries = await bankReconciliationRepository.getEntries(reconciliation.id);
        return { ...reconciliation, entries };
      })
    );

    return {
      data: dataWithEntries,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  /**
   * Get bank reconciliation by ID
   */
  async getBankReconciliationById(id: string): Promise<BankReconciliationResponse> {
    const bankReconciliation = await bankReconciliationRepository.findById(id);
    if (!bankReconciliation) {
      throw new NotFoundError(`Bank Reconciliation ${id} not found`);
    }
    const entries = await bankReconciliationRepository.getEntries(id);
    return { ...bankReconciliation, entries };
  }

  /**
   * Create bank reconciliation
   */
  async createBankReconciliation(
    data: CreateBankReconciliationDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<BankReconciliationResponse> {
    // Validate bank reconciliation data
    await bankReconciliationValidation.validateBankReconciliation(data);

    // Calculate account opening balance if not provided (Frappe behavior)
    let accountOpeningBalance = data.accountOpeningBalance;
    if (!accountOpeningBalance && data.accountId && data.fromDate && data.companyId) {
      accountOpeningBalance = await bankReconciliationValidation.getAccountOpeningBalance(
        data.accountId,
        data.fromDate,
        data.companyId
      );
    }

    // Prepare entries
    const entries: NewBankReconciliationEntry[] | undefined = data.entries?.map(entry => ({
      bankReconciliationId: '', // Will be set by repository
      voucherType: entry.voucherType || null,
      voucherNo: entry.voucherNo || null,
      postingDate: entry.postingDate ? new Date(entry.postingDate).toISOString().split('T')[0] : null,
      referenceDate: entry.referenceDate ? new Date(entry.referenceDate).toISOString().split('T')[0] : null,
      debit: entry.debit ? String(roundTo(typeof entry.debit === 'string' ? parseFloat(entry.debit) : entry.debit, 2)) : '0',
      credit: entry.credit ? String(roundTo(typeof entry.credit === 'string' ? parseFloat(entry.credit) : entry.credit, 2)) : '0',
      amount: entry.amount ? String(roundTo(typeof entry.amount === 'string' ? parseFloat(entry.amount) : entry.amount, 2)) : '0',
      clearanceDate: entry.clearanceDate ? new Date(entry.clearanceDate).toISOString().split('T')[0] : null,
      isReconciled: entry.isReconciled || false,
      remarks: entry.remarks || null,
    }));

    // Create bank reconciliation
    const bankReconciliation = await bankReconciliationRepository.create(
      {
        companyId: data.companyId,
        bankAccountId: data.bankAccountId,
        accountId: data.accountId,
        fromDate: data.fromDate,
        toDate: data.toDate,
        accountOpeningBalance: accountOpeningBalance ? String(roundTo(typeof accountOpeningBalance === 'string' ? parseFloat(accountOpeningBalance) : accountOpeningBalance, 2)) : '0',
        bankStatementClosingBalance: data.bankStatementClosingBalance ? String(roundTo(typeof data.bankStatementClosingBalance === 'string' ? parseFloat(data.bankStatementClosingBalance) : data.bankStatementClosingBalance, 2)) : '0',
        accountCurrency: data.accountCurrency,
        filterByReferenceDate: data.filterByReferenceDate || false,
        fromReferenceDate: data.fromReferenceDate ? new Date(data.fromReferenceDate).toISOString().split('T')[0] : undefined,
        toReferenceDate: data.toReferenceDate ? new Date(data.toReferenceDate).toISOString().split('T')[0] : undefined,
        status: 'Draft',
        remarks: data.remarks,
        isActive: true,
        createdBy: userId,
        updatedBy: userId,
      },
      entries
    );

    const createdEntries = await bankReconciliationRepository.getEntries(bankReconciliation.id);

    // Log activity
    if (userId) {
      await activityLogger.logCreate(
        userId,
        'Bank Reconciliation',
        bankReconciliation.id,
        `Created Bank Reconciliation: ${bankReconciliation.fromDate} to ${bankReconciliation.toDate}`,
        { ...data }
      );
    }

    return { ...bankReconciliation, entries: createdEntries };
  }

  /**
   * Update bank reconciliation
   */
  async updateBankReconciliation(
    id: string,
    data: UpdateBankReconciliationDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<BankReconciliationResponse> {
    // Check if bank reconciliation exists
    const existing = await bankReconciliationRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Bank Reconciliation ${id} not found`);
    }

    if (!existing.isActive) {
      throw new ConflictError('Cannot update deleted bank reconciliation');
    }

    if (existing.status === 'Reconciled') {
      throw new ConflictError('Cannot update reconciled bank reconciliation');
    }

    // Validate bank reconciliation data
    await bankReconciliationValidation.validateBankReconciliation(data, id);

    // Get previous data for activity log
    const previousData = { ...existing };

    // Prepare entries if provided
    const entries: NewBankReconciliationEntry[] | undefined = data.entries?.map(entry => ({
      bankReconciliationId: id,
      voucherType: entry.voucherType || null,
      voucherNo: entry.voucherNo || null,
      postingDate: entry.postingDate ? new Date(entry.postingDate).toISOString().split('T')[0] : null,
      referenceDate: entry.referenceDate ? new Date(entry.referenceDate).toISOString().split('T')[0] : null,
      debit: entry.debit ? String(roundTo(typeof entry.debit === 'string' ? parseFloat(entry.debit) : entry.debit, 2)) : '0',
      credit: entry.credit ? String(roundTo(typeof entry.credit === 'string' ? parseFloat(entry.credit) : entry.credit, 2)) : '0',
      amount: entry.amount ? String(roundTo(typeof entry.amount === 'string' ? parseFloat(entry.amount) : entry.amount, 2)) : '0',
      clearanceDate: entry.clearanceDate ? new Date(entry.clearanceDate).toISOString().split('T')[0] : null,
      isReconciled: entry.isReconciled || false,
      remarks: entry.remarks || null,
    }));

    // Update bank reconciliation
    const updateData: any = {};
    if (data.fromDate) updateData.fromDate = data.fromDate;
    if (data.toDate) updateData.toDate = data.toDate;
    if (data.accountOpeningBalance !== undefined) {
      updateData.accountOpeningBalance = String(roundTo(typeof data.accountOpeningBalance === 'string' ? parseFloat(data.accountOpeningBalance) : data.accountOpeningBalance, 2));
    }
    if (data.bankStatementClosingBalance !== undefined) {
      updateData.bankStatementClosingBalance = String(roundTo(typeof data.bankStatementClosingBalance === 'string' ? parseFloat(data.bankStatementClosingBalance) : data.bankStatementClosingBalance, 2));
    }
    if (data.accountCurrency !== undefined) updateData.accountCurrency = data.accountCurrency;
    if (data.filterByReferenceDate !== undefined) updateData.filterByReferenceDate = data.filterByReferenceDate;
    if (data.fromReferenceDate !== undefined) {
      updateData.fromReferenceDate = data.fromReferenceDate ? new Date(data.fromReferenceDate).toISOString().split('T')[0] : undefined;
    }
    if (data.toReferenceDate !== undefined) {
      updateData.toReferenceDate = data.toReferenceDate ? new Date(data.toReferenceDate).toISOString().split('T')[0] : undefined;
    }
    if (data.remarks !== undefined) updateData.remarks = data.remarks;
    updateData.updatedBy = userId;

    const bankReconciliation = await bankReconciliationRepository.update(id, updateData, entries);
    const updatedEntries = await bankReconciliationRepository.getEntries(id);

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Bank Reconciliation',
        bankReconciliation.id,
        previousData,
        bankReconciliation,
        `Updated Bank Reconciliation: ${bankReconciliation.fromDate} to ${bankReconciliation.toDate}`,
        data,
        _ipAddress,
        _userAgent
      );
    }

    return { ...bankReconciliation, entries: updatedEntries };
  }

  /**
   * Delete bank reconciliation (soft delete)
   */
  async deleteBankReconciliation(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ id: string; fromDate: string; toDate: string; disabled: boolean }> {
    // Check if bank reconciliation exists
    const bankReconciliation = await bankReconciliationRepository.findById(id);
    if (!bankReconciliation) {
      throw new NotFoundError(`Bank Reconciliation ${id} not found`);
    }

    if (!bankReconciliation.isActive) {
      throw new ConflictError('Bank reconciliation is already deleted');
    }

    if (bankReconciliation.status === 'Reconciled') {
      throw new ConflictError('Cannot delete reconciled bank reconciliation');
    }

    // Soft delete (set isActive to false)
    await bankReconciliationRepository.delete(id);
    const updated = await bankReconciliationRepository.findById(id);

    // Log activity
    if (userId) {
      await activityLogger.logDelete(
        userId,
        'Bank Reconciliation',
        bankReconciliation.id,
        `Deleted Bank Reconciliation: ${bankReconciliation.fromDate} to ${bankReconciliation.toDate}`,
        bankReconciliation
      );
    }

    return {
      id: bankReconciliation.id,
      fromDate: bankReconciliation.fromDate,
      toDate: bankReconciliation.toDate,
      disabled: updated?.isActive === false,
    };
  }

  /**
   * Calculate closing balance from entries
   * Uses business logic to calculate closing balance
   */
  calculateClosingBalance(
    openingBalance: number,
    entries: Array<{ debit?: string; credit?: string }>
  ): number {
    const entryList = entries.map(entry => ({
      voucherType: '',
      voucherNo: '',
      postingDate: '',
      debit: parseFloat(entry.debit || '0'),
      credit: parseFloat(entry.credit || '0'),
      amount: parseFloat(entry.debit || '0') - parseFloat(entry.credit || '0'),
      isReconciled: false,
    }));

    return bankReconciliationBusinessLogic.calculateClosingBalance(openingBalance, entryList);
  }

  /**
   * Reconcile entries by setting clearance date
   * Uses business logic to reconcile entries
   */
  async reconcileEntries(
    id: string,
    entryIds: string[],
    clearanceDate: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<BankReconciliationResponse> {
    const bankReconciliation = await bankReconciliationRepository.findById(id);
    if (!bankReconciliation) {
      throw new NotFoundError(`Bank Reconciliation ${id} not found`);
    }

    const entries = await bankReconciliationRepository.getEntries(id);
    const entriesToReconcile = entries.filter(e => entryIds.includes(e.id));

    // Use business logic to reconcile
    const reconciledEntries = bankReconciliationBusinessLogic.reconcileEntries(
      entriesToReconcile.map(e => ({
        voucherType: e.voucherType || '',
        voucherNo: e.voucherNo || '',
        postingDate: e.postingDate || '',
        debit: parseFloat(e.debit || '0'),
        credit: parseFloat(e.credit || '0'),
        amount: parseFloat(e.amount || '0'),
        clearanceDate: e.clearanceDate || undefined,
        isReconciled: e.isReconciled || false,
      })),
      clearanceDate
    );

    // Update entries in database - update all entries at once
    const updatedEntriesData = entries.map(e => {
      const reconciled = reconciledEntries.find(re => 
        re.voucherNo === e.voucherNo && re.voucherType === e.voucherType
      );
      if (reconciled && entryIds.includes(e.id)) {
        return {
          bankReconciliationId: id,
          voucherType: e.voucherType || null,
          voucherNo: e.voucherNo || null,
          postingDate: e.postingDate || null,
          referenceDate: e.referenceDate || null,
          debit: e.debit || '0',
          credit: e.credit || '0',
          amount: e.amount || '0',
          clearanceDate: reconciled.clearanceDate || null,
          isReconciled: reconciled.isReconciled || false,
          remarks: e.remarks || null,
        };
      }
      return {
        bankReconciliationId: id,
        voucherType: e.voucherType || null,
        voucherNo: e.voucherNo || null,
        postingDate: e.postingDate || null,
        referenceDate: e.referenceDate || null,
        debit: e.debit || '0',
        credit: e.credit || '0',
        amount: e.amount || '0',
        clearanceDate: e.clearanceDate || null,
        isReconciled: e.isReconciled || false,
        remarks: e.remarks || null,
      };
    });

    // Update bank reconciliation with new entries
    await bankReconciliationRepository.update(id, {}, updatedEntriesData);

    const updatedEntries = await bankReconciliationRepository.getEntries(id);

    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Bank Reconciliation',
        bankReconciliation.id,
        bankReconciliation,
        { ...bankReconciliation, entries: updatedEntries },
        `Reconciled ${entryIds.length} entries in Bank Reconciliation`,
        { entryIds, clearanceDate },
        _ipAddress,
        _userAgent
      );
    }

    return { ...bankReconciliation, entries: updatedEntries };
  }

  /**
   * Reconcile bank reconciliation
   */
  async reconcileBankReconciliation(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<BankReconciliationResponse> {
    const bankReconciliation = await bankReconciliationRepository.findById(id);
    if (!bankReconciliation) {
      throw new NotFoundError(`Bank Reconciliation ${id} not found`);
    }

    if (bankReconciliation.status === 'Reconciled') {
      throw new ConflictError('Bank reconciliation is already reconciled');
    }

    // Update status to Reconciled
    const reconciled = await bankReconciliationRepository.updateStatus(id, 'Reconciled');
    const entries = await bankReconciliationRepository.getEntries(id);

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Bank Reconciliation',
        bankReconciliation.id,
        bankReconciliation,
        { ...reconciled, status: 'Reconciled' },
        `Reconciled Bank Reconciliation: ${bankReconciliation.fromDate} to ${bankReconciliation.toDate}`,
        { status: 'Reconciled' },
        _ipAddress,
        _userAgent
      );
    }

    return { ...reconciled, entries };
  }
}

export const bankReconciliationService = new BankReconciliationService();


