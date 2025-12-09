import { modeOfPaymentRepository } from '../repositories/modeOfPayment.repository';
import { CreateModeOfPaymentDto, UpdateModeOfPaymentDto, ModeOfPaymentResponse, GetModeOfPaymentsQuery } from '../types/modeOfPayment.types';
import { NotFoundError } from '../../../../../shared/utils/errors';
import { modeOfPaymentValidation } from './modeOfPayment.validation';
import { activityLogger } from '../../../../../shared/services/activityLogger.service';
import { NewModeOfPaymentAccount } from '../../../../../db/schema';
import { modeOfPaymentBusinessLogic } from './modeOfPayment.businessLogic';

export class ModeOfPaymentService {
  /**
   * Get all modes of payment with filters
   */
  async getAllModeOfPayments(filters?: GetModeOfPaymentsQuery): Promise<{
    data: ModeOfPaymentResponse[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await modeOfPaymentRepository.findAll(filters);

    // Fetch accounts for each mode of payment
    const modesOfPaymentWithAccounts = await Promise.all(
      result.data.map(async (modeOfPayment) => {
        const accounts = await modeOfPaymentRepository.findAccountsByModeOfPaymentId(modeOfPayment.id);
        return {
          ...modeOfPayment,
          accounts,
        };
      })
    );

    return {
      data: modesOfPaymentWithAccounts,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  /**
   * Get mode of payment by ID
   */
  async getModeOfPaymentById(id: string): Promise<ModeOfPaymentResponse> {
    const modeOfPayment = await modeOfPaymentRepository.findById(id);
    if (!modeOfPayment) {
      throw new NotFoundError(`Mode of Payment ${id} not found`);
    }

    const accounts = await modeOfPaymentRepository.findAccountsByModeOfPaymentId(modeOfPayment.id);

    return {
      ...modeOfPayment,
      accounts,
    };
  }

  /**
   * Create mode of payment
   */
  async createModeOfPayment(
    data: CreateModeOfPaymentDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<ModeOfPaymentResponse> {
    // Validate mode of payment data
    await modeOfPaymentValidation.validateModeOfPayment(data);
    await modeOfPaymentValidation.validateUniqueName(data.modeOfPayment);

    // Prepare accounts
    const accounts: NewModeOfPaymentAccount[] | undefined = data.accounts && data.accounts.length > 0
      ? data.accounts.map((acc) => ({
          modeOfPaymentId: '', // Will be set by repository
          companyId: acc.companyId,
          defaultAccountId: acc.defaultAccountId,
        } as NewModeOfPaymentAccount))
      : undefined;

    // Create mode of payment
    const modeOfPayment = await modeOfPaymentRepository.create(
      {
        modeOfPayment: data.modeOfPayment,
        enabled: data.enabled ?? true,
        type: data.type,
        isActive: true,
        createdBy: userId,
        updatedBy: userId,
      },
      accounts
    );

    // Log activity
    if (userId) {
      await activityLogger.logCreate(
        userId,
        'Mode of Payment',
        modeOfPayment.id,
        `Created Mode of Payment: ${modeOfPayment.modeOfPayment}`,
        { ...data }
      );
    }

    const accountsResult = await modeOfPaymentRepository.findAccountsByModeOfPaymentId(modeOfPayment.id);

    return {
      ...modeOfPayment,
      accounts: accountsResult,
    };
  }

  /**
   * Update mode of payment
   */
  async updateModeOfPayment(
    id: string,
    data: UpdateModeOfPaymentDto,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<ModeOfPaymentResponse> {
    // Check if mode of payment exists
    const existing = await modeOfPaymentRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Mode of Payment ${id} not found`);
    }

    // Validate mode of payment data
    await modeOfPaymentValidation.validateModeOfPayment(data, id);
    if (data.modeOfPayment && data.modeOfPayment !== existing.modeOfPayment) {
      await modeOfPaymentValidation.validateUniqueName(data.modeOfPayment, id);
    }

    // Get previous data for activity log
    const previousData = { ...existing };

    // Prepare accounts
    const accounts: NewModeOfPaymentAccount[] | undefined = data.accounts && data.accounts.length > 0
      ? data.accounts.map((acc) => ({
          modeOfPaymentId: id, // Will be set correctly by repository
          companyId: acc.companyId,
          defaultAccountId: acc.defaultAccountId,
        } as NewModeOfPaymentAccount))
      : undefined;

    // Update mode of payment
    const modeOfPayment = await modeOfPaymentRepository.update(
      id,
      {
        modeOfPayment: data.modeOfPayment,
        enabled: data.enabled,
        type: data.type,
        updatedBy: userId,
      },
      accounts
    );

    // Log activity
    if (userId) {
      await activityLogger.logUpdate(
        userId,
        'Mode of Payment',
        modeOfPayment.id,
        previousData,
        modeOfPayment,
        `Updated Mode of Payment: ${modeOfPayment.modeOfPayment}`,
        data,
        _ipAddress,
        _userAgent
      );
    }

    const accountsResult = await modeOfPaymentRepository.findAccountsByModeOfPaymentId(modeOfPayment.id);

    return {
      ...modeOfPayment,
      accounts: accountsResult,
    };
  }

  /**
   * Get default account for mode of payment and company
   * Uses business logic to get default account
   */
  async getDefaultAccount(
    modeOfPaymentId: string,
    companyId: string
  ): Promise<string | null> {
    const modeOfPayment = await modeOfPaymentRepository.findById(modeOfPaymentId);
    if (!modeOfPayment) {
      return null;
    }

    const accounts = await modeOfPaymentRepository.findAccountsByModeOfPaymentId(modeOfPaymentId);
    return modeOfPaymentBusinessLogic.getDefaultAccount(
      modeOfPaymentId,
      companyId,
      accounts.map(acc => ({
        companyId: acc.companyId,
        defaultAccountId: acc.defaultAccountId,
      }))
    );
  }

  /**
   * Delete mode of payment (soft delete)
   */
  async deleteModeOfPayment(
    id: string,
    userId?: string,
    _ipAddress?: string,
    _userAgent?: string
  ): Promise<{ id: string; modeOfPayment: string }> {
    // Check if mode of payment exists
    const modeOfPayment = await modeOfPaymentRepository.findById(id);
    if (!modeOfPayment) {
      throw new NotFoundError(`Mode of Payment ${id} not found`);
    }

    // Soft delete mode of payment
    await modeOfPaymentRepository.delete(id);

    // Log activity
    if (userId) {
      await activityLogger.logDelete(
        userId,
        'Mode of Payment',
        modeOfPayment.id,
        `Deleted Mode of Payment: ${modeOfPayment.modeOfPayment}`,
        modeOfPayment
      );
    }

    return {
      id: modeOfPayment.id,
      modeOfPayment: modeOfPayment.modeOfPayment,
    };
  }
}

export const modeOfPaymentService = new ModeOfPaymentService();

