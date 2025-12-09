import { glEntryRepository } from '../repositories/glEntry.repository';
import { CreateGLEntryDto, UpdateGLEntryDto, GLEntryResponse, GetGLEntriesQuery } from '../types/glEntry.types';
import { NotFoundError } from '../../../../../shared/utils/errors';
import { glEntryValidation } from './glEntry.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { glEntryBusinessLogic } from './glEntry.businessLogic';

export class GLEntryService {
  async getAllGLEntries(filters?: GetGLEntriesQuery): Promise<{
    data: GLEntryResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await glEntryRepository.findAll(filters);
    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  async getGLEntryById(id: string): Promise<GLEntryResponse> {
    const glEntry = await glEntryRepository.findById(id);
    if (!glEntry) {
      throw new NotFoundError(`GL Entry ${id} not found`);
    }
    return glEntry;
  }

  async createGLEntry(
    data: CreateGLEntryDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<GLEntryResponse> {
    await glEntryValidation.validateGLEntry(data);

    const glEntry = await glEntryRepository.create({
      companyId: data.companyId,
      postingDate: data.postingDate,
      accountId: data.accountId,
      partyType: data.partyType,
      party: data.party,
      costCenterId: data.costCenterId,
      project: data.project,
      fiscalYear: data.fiscalYear,
      voucherType: data.voucherType,
      voucherNo: data.voucherNo,
      againstVoucherType: data.againstVoucherType,
      againstVoucher: data.againstVoucher,
      accountCurrency: data.accountCurrency,
      debit: String(data.debit),
      credit: String(data.credit),
      debitInAccountCurrency: data.debitInAccountCurrency ? String(data.debitInAccountCurrency) : null,
      creditInAccountCurrency: data.creditInAccountCurrency ? String(data.creditInAccountCurrency) : null,
      against: data.against,
      remarks: data.remarks,
      isOpening: data.isOpening,
      isCancelled: false,
    });

    if (userId) {
      await activityLogger.logCreate(
        userId,
        'GL Entry',
        glEntry.id,
        `Created GL Entry: ${glEntry.voucherType} - ${glEntry.voucherNo}`,
        { ...data }
      );
    }

    return glEntry;
  }

  async updateGLEntry(
    id: string,
    data: UpdateGLEntryDto,
    userId?: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<GLEntryResponse> {
    const existing = await glEntryRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`GL Entry ${id} not found`);
    }

    // Cannot update cancelled entries
    if (existing.isCancelled) {
      throw new NotFoundError('Cannot update cancelled GL entry');
    }

    await glEntryValidation.validateGLEntry(data, id);

    const previousData = { ...existing };

    const updateData: any = {};
    if (data.debit !== undefined) updateData.debit = String(data.debit);
    if (data.credit !== undefined) updateData.credit = String(data.credit);
    if (data.debitInAccountCurrency !== undefined) updateData.debitInAccountCurrency = String(data.debitInAccountCurrency);
    if (data.creditInAccountCurrency !== undefined) updateData.creditInAccountCurrency = String(data.creditInAccountCurrency);
    if (data.postingDate !== undefined) updateData.postingDate = data.postingDate;
    if (data.accountId !== undefined) updateData.accountId = data.accountId;
    if (data.remarks !== undefined) updateData.remarks = data.remarks;

    const glEntry = await glEntryRepository.update(id, updateData);

    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'GL Entry',
        glEntry.id,
        previousData,
        glEntry,
        `Updated GL Entry: ${glEntry.voucherType} - ${glEntry.voucherNo}`,
        data,
        ipAddress,
        userAgent
      );
    }

    return glEntry;
  }

  async deleteGLEntry(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ id: string; voucherType: string; voucherNo: string }> {
    const glEntry = await glEntryRepository.findById(id);
    if (!glEntry) {
      throw new NotFoundError(`GL Entry ${id} not found`);
    }

    await glEntryRepository.delete(id);

    if (userId) {
      await activityLogger.logDelete(
        userId,
        'GL Entry',
        glEntry.id,
        `Deleted GL Entry: ${glEntry.voucherType} - ${glEntry.voucherNo}`,
        glEntry
      );
    }

    return {
      id: glEntry.id,
      voucherType: glEntry.voucherType || '',
      voucherNo: glEntry.voucherNo || '',
    };
  }

  /**
   * Update against account in GL entries
   * Uses business logic to update against account
   */
  updateAgainstAccount(
    againstAccounts: string[]
  ): string {
    return glEntryBusinessLogic.updateAgainstAccount(againstAccounts);
  }

  /**
   * Validate frozen account
   * Uses business logic to validate account is not frozen
   */
  async validateFrozenAccount(
    accountId: string,
    postingDate: string
  ): Promise<boolean> {
    return glEntryBusinessLogic.validateFrozenAccount(accountId, postingDate);
  }

  /**
   * Cancel GL entries by voucher
   */
  async cancelGLEntries(
    voucherType: string,
    voucherNo: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ cancelled: number }> {
    const entries = await glEntryRepository.findByVoucher(voucherType, voucherNo);
    if (entries.length === 0) {
      throw new NotFoundError(`No GL entries found for ${voucherType} - ${voucherNo}`);
    }

    await glEntryRepository.cancel(voucherType, voucherNo);

    if (userId) {
      for (const entry of entries) {
        await activityLogger.logUpdate(
          userId,
          'GL Entry',
          entry.id,
          entry,
          { ...entry, isCancelled: true },
          `Cancelled GL Entry: ${entry.voucherType} - ${entry.voucherNo}`,
          { isCancelled: true },
          _ipAddress,
          _userAgent
        );
      }
    }

    return { cancelled: entries.length };
  }
}

export const glEntryService = new GLEntryService();

