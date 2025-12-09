import { CreateGLEntryDto, UpdateGLEntryDto } from '../types/glEntry.types';
import { UnprocessableEntityError, NotFoundError } from '../../../../../shared/utils/errors';
import { accounts as accountsTable, companies } from '../../../../../db/schema';
import { db } from '../../../../../config/database';
import { eq } from 'drizzle-orm';

export class GLEntryValidation {
  /**
   * Main validation method - validates all business rules
   */
  async validateGLEntry(
    data: CreateGLEntryDto | UpdateGLEntryDto,
    _glEntryId?: string
  ): Promise<void> {
    // Validate company exists
    if (data.companyId) {
      const [company] = await db
        .select()
        .from(companies)
        .where(eq(companies.id, data.companyId))
        .limit(1);

      if (!company) {
        throw new NotFoundError(`Company ${data.companyId} not found`);
      }
    }

    // Validate account exists
    if (data.accountId) {
      const [account] = await db
        .select()
        .from(accountsTable)
        .where(eq(accountsTable.id, data.accountId))
        .limit(1);

      if (!account) {
        throw new NotFoundError(`Account ${data.accountId} not found`);
      }

      if (!account.isActive) {
        throw new UnprocessableEntityError(`Account ${data.accountId} is disabled`);
      }

      // Validate account belongs to company
      if (data.companyId && account.companyId !== data.companyId) {
        throw new UnprocessableEntityError(
          `Account ${data.accountId} does not belong to company ${data.companyId}`
        );
      }
    }

    // Validate debit and credit
    const debit = typeof data.debit === 'string' ? parseFloat(data.debit) : data.debit || 0;
    const credit = typeof data.credit === 'string' ? parseFloat(data.credit) : data.credit || 0;

    if (debit < 0) {
      throw new UnprocessableEntityError('Debit amount cannot be negative');
    }

    if (credit < 0) {
      throw new UnprocessableEntityError('Credit amount cannot be negative');
    }

    // Cannot have both debit and credit
    if (debit > 0 && credit > 0) {
      throw new UnprocessableEntityError('Cannot have both debit and credit in the same GL entry');
    }

    // Must have at least one
    if (debit === 0 && credit === 0) {
      throw new UnprocessableEntityError('Either debit or credit must be greater than zero');
    }

    // Validate posting date
    if (data.postingDate) {
      const postingDate = new Date(data.postingDate);
      if (isNaN(postingDate.getTime())) {
        throw new UnprocessableEntityError('Invalid posting date');
      }
    }

    // Validate voucher type and number are provided together
    if (data.voucherType && !data.voucherNo) {
      throw new UnprocessableEntityError('Voucher Number is required when Voucher Type is provided');
    }

    if (data.voucherNo && !data.voucherType) {
      throw new UnprocessableEntityError('Voucher Type is required when Voucher Number is provided');
    }
  }
}

export const glEntryValidation = new GLEntryValidation();

