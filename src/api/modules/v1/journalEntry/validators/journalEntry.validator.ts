import Joi from 'joi';

const JOURNAL_ENTRY_TYPES = [
  'Journal Entry',
  'Inter Company Journal Entry',
  'Bank Entry',
  'Cash Entry',
  'Credit Card Entry',
  'Debit Note',
  'Credit Note',
  'Contra Entry',
  'Opening Entry',
  'Depreciation Entry',
] as const;

export const journalEntryAccountSchema = Joi.object({
  accountId: Joi.string().required(),
  partyType: Joi.string().optional().max(50),
  party: Joi.string().optional().max(255),
  costCenterId: Joi.string().optional(),
  project: Joi.string().optional().max(255),
  debit: Joi.number().min(0).optional(),
  credit: Joi.number().min(0).optional(),
  debitInAccountCurrency: Joi.number().min(0).optional(),
  creditInAccountCurrency: Joi.number().min(0).optional(),
  accountCurrency: Joi.string().optional().max(10),
  exchangeRate: Joi.number().min(0).optional().default(1),
  referenceType: Joi.string().optional().max(50),
  referenceName: Joi.string().optional().max(255),
  referenceDueDate: Joi.date().optional(),
  referenceDetailNo: Joi.string().optional().max(255),
  userRemark: Joi.string().optional(),
}).custom((value, helpers) => {
  // Cannot have both debit and credit
  if (value.debit && value.credit && value.debit > 0 && value.credit > 0) {
    return helpers.error('any.invalid', { message: 'Cannot have both debit and credit in the same entry' });
  }
  // At least one must be provided
  if ((!value.debit || value.debit === 0) && (!value.credit || value.credit === 0)) {
    return helpers.error('any.invalid', { message: 'Either debit or credit must be provided' });
  }
  return value;
});

export const createJournalEntrySchema = Joi.object({
  namingSeries: Joi.string().optional().max(50),
  title: Joi.string().optional().max(255),
  voucherType: Joi.string().valid(...Object.values(JOURNAL_ENTRY_TYPES)).required(),
  companyId: Joi.string().required(),
  postingDate: Joi.date().required(),
  financeBook: Joi.string().optional(),
  isSystemGenerated: Joi.boolean().optional().default(false),
  reversalOf: Joi.string().optional(),
  multiCurrency: Joi.boolean().optional().default(false),
  totalAmountCurrency: Joi.string().optional().max(10),
  totalAmount: Joi.number().optional(),
  userRemark: Joi.string().optional(),
  remark: Joi.string().optional(),
  chequeNo: Joi.string().optional().max(50),
  chequeDate: Joi.date().optional(),
  clearanceDate: Joi.date().optional(),
  billNo: Joi.string().optional().max(50),
  billDate: Joi.date().optional(),
  dueDate: Joi.date().optional(),
  isOpening: Joi.boolean().optional().default(false),
  accounts: Joi.array().items(journalEntryAccountSchema).min(1).required(),
}).custom((value, helpers) => {
  // Validate debit/credit balance
  let totalDebit = 0;
  let totalCredit = 0;

  value.accounts.forEach((account: any) => {
    totalDebit += parseFloat(account.debit || 0);
    totalCredit += parseFloat(account.credit || 0);
  });

  const difference = Math.abs(totalDebit - totalCredit);
  if (difference > 0.01) { // Allow small floating point differences
    return helpers.error('any.invalid', {
      message: `Total debit (${totalDebit}) must equal total credit (${totalCredit}). Difference: ${difference}`,
    });
  }

  return value;
});

export const updateJournalEntrySchema = Joi.object({
  namingSeries: Joi.string().optional().max(50),
  title: Joi.string().optional().max(255),
  voucherType: Joi.string().valid(...Object.values(JOURNAL_ENTRY_TYPES)).optional(),
  companyId: Joi.string().optional(),
  postingDate: Joi.date().optional(),
  financeBook: Joi.string().optional(),
  isSystemGenerated: Joi.boolean().optional(),
  reversalOf: Joi.string().optional(),
  multiCurrency: Joi.boolean().optional(),
  totalAmountCurrency: Joi.string().optional().max(10),
  totalAmount: Joi.number().optional(),
  userRemark: Joi.string().optional(),
  remark: Joi.string().optional(),
  chequeNo: Joi.string().optional().max(50),
  chequeDate: Joi.date().optional(),
  clearanceDate: Joi.date().optional(),
  billNo: Joi.string().optional().max(50),
  billDate: Joi.date().optional(),
  dueDate: Joi.date().optional(),
  isOpening: Joi.boolean().optional(),
  accounts: Joi.array().items(journalEntryAccountSchema).min(1).optional(),
}).custom((value, helpers) => {
  // Validate debit/credit balance if accounts are provided
  if (value.accounts && value.accounts.length > 0) {
    let totalDebit = 0;
    let totalCredit = 0;

    value.accounts.forEach((account: any) => {
      totalDebit += parseFloat(account.debit || 0);
      totalCredit += parseFloat(account.credit || 0);
    });

    const difference = Math.abs(totalDebit - totalCredit);
    if (difference > 0.01) {
      return helpers.error('any.invalid', {
        message: `Total debit (${totalDebit}) must equal total credit (${totalCredit}). Difference: ${difference}`,
      });
    }
  }

  return value;
});

export const getJournalEntryParamsSchema = Joi.object({
  id: Joi.string().required(),
});

export const getJournalEntriesQuerySchema = Joi.object({
  companyId: Joi.string().allow('').optional(),
  voucherType: Joi.string().valid(...Object.values(JOURNAL_ENTRY_TYPES), '').optional(),
  status: Joi.string().valid('Draft', 'Submitted', 'Cancelled', '').optional(),
  fromDate: Joi.alternatives().try(Joi.date(), Joi.string().allow('')).optional(),
  toDate: Joi.alternatives().try(Joi.date(), Joi.string().allow('')).optional(),
  page: Joi.number().integer().min(1).optional().default(1),
  limit: Joi.number().integer().min(1).max(100).optional().default(10),
  search: Joi.string().allow('').optional(),
});

