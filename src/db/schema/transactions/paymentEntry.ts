import { pgTable, varchar, timestamp, date, decimal, boolean, text, pgEnum } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies } from '../core/company';
import { accounts } from '../core/account';
import { costCenters } from '../core/costCenter';

export const paymentEntryTypeEnum = pgEnum('payment_entry_type', [
  'Pay',
  'Receive',
  'Internal Transfer',
]);

export const paymentEntries = pgTable('payment_entries', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  namingSeries: varchar('naming_series', { length: 50 }),
  paymentType: paymentEntryTypeEnum('payment_type').notNull(),
  companyId: varchar('company_id', { length: 255 }).notNull().references(() => companies.id),
  postingDate: date('posting_date').notNull(),
  referenceDate: date('reference_date'),
  referenceNo: varchar('reference_no', { length: 255 }),
  clearanceDate: date('clearance_date'),
  partyType: varchar('party_type', { length: 50 }), // Customer, Supplier, Employee, etc.
  party: varchar('party', { length: 255 }), // Dynamic link to party
  partyName: varchar('party_name', { length: 255 }),
  modeOfPayment: varchar('mode_of_payment', { length: 255 }),
  bankAccount: varchar('bank_account', { length: 255 }),
  partyBankAccount: varchar('party_bank_account', { length: 255 }),
  paidFrom: varchar('paid_from', { length: 255 }).references(() => accounts.id),
  paidFromAccountType: varchar('paid_from_account_type', { length: 50 }),
  paidFromAccountCurrency: varchar('paid_from_account_currency', { length: 10 }),
  paidTo: varchar('paid_to', { length: 255 }).references(() => accounts.id),
  paidToAccountType: varchar('paid_to_account_type', { length: 50 }),
  paidToAccountCurrency: varchar('paid_to_account_currency', { length: 10 }),
  paidAmount: decimal('paid_amount', { precision: 20, scale: 2 }).default('0'),
  paidAmountAfterTax: decimal('paid_amount_after_tax', { precision: 20, scale: 2 }).default('0'),
  receivedAmount: decimal('received_amount', { precision: 20, scale: 2 }).default('0'),
  receivedAmountAfterTax: decimal('received_amount_after_tax', { precision: 20, scale: 2 }).default('0'),
  sourceExchangeRate: decimal('source_exchange_rate', { precision: 20, scale: 6 }).default('1'),
  targetExchangeRate: decimal('target_exchange_rate', { precision: 20, scale: 6 }).default('1'),
  basePaidAmount: decimal('base_paid_amount', { precision: 20, scale: 2 }).default('0'),
  basePaidAmountAfterTax: decimal('base_paid_amount_after_tax', { precision: 20, scale: 2 }).default('0'),
  baseReceivedAmount: decimal('base_received_amount', { precision: 20, scale: 2 }).default('0'),
  baseReceivedAmountAfterTax: decimal('base_received_amount_after_tax', { precision: 20, scale: 2 }).default('0'),
  totalAllocatedAmount: decimal('total_allocated_amount', { precision: 20, scale: 2 }).default('0'),
  baseTotalAllocatedAmount: decimal('base_total_allocated_amount', { precision: 20, scale: 2 }).default('0'),
  unallocatedAmount: decimal('unallocated_amount', { precision: 20, scale: 2 }).default('0'),
  differenceAmount: decimal('difference_amount', { precision: 20, scale: 2 }).default('0'),
  writeOffDifferenceAmount: boolean('write_off_difference_amount').default(false),
  totalTaxesAndCharges: decimal('total_taxes_and_charges', { precision: 20, scale: 2 }).default('0'),
  baseTotalTaxesAndCharges: decimal('base_total_taxes_and_charges', { precision: 20, scale: 2 }).default('0'),
  costCenterId: varchar('cost_center_id', { length: 255 }).references(() => costCenters.id),
  project: varchar('project', { length: 255 }),
  remarks: text('remarks'),
  status: varchar('status', { length: 50 }).default('Draft'),
  isOpening: boolean('is_opening').default(false),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export const paymentEntryReferences = pgTable('payment_entry_references', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  paymentEntryId: varchar('payment_entry_id', { length: 255 }).notNull().references(() => paymentEntries.id, { onDelete: 'cascade' }),
  referenceDoctype: varchar('reference_doctype', { length: 50 }).notNull(), // Sales Invoice, Purchase Invoice, Journal Entry, etc.
  referenceName: varchar('reference_name', { length: 255 }).notNull(),
  dueDate: date('due_date'),
  billNo: varchar('bill_no', { length: 255 }),
  totalAmount: decimal('total_amount', { precision: 20, scale: 2 }).default('0'),
  outstandingAmount: decimal('outstanding_amount', { precision: 20, scale: 2 }).default('0'),
  allocatedAmount: decimal('allocated_amount', { precision: 20, scale: 2 }).default('0'),
  exchangeRate: decimal('exchange_rate', { precision: 20, scale: 6 }).default('1'),
  exchangeGainLoss: decimal('exchange_gain_loss', { precision: 20, scale: 2 }).default('0'),
  accountId: varchar('account_id', { length: 255 }).references(() => accounts.id),
  accountType: varchar('account_type', { length: 50 }),
  paymentTerm: varchar('payment_term', { length: 255 }),
  paymentRequest: varchar('payment_request', { length: 255 }),
  advanceVoucherType: varchar('advance_voucher_type', { length: 50 }),
  advanceVoucherNo: varchar('advance_voucher_no', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type PaymentEntry = typeof paymentEntries.$inferSelect;
export type NewPaymentEntry = typeof paymentEntries.$inferInsert;
export type PaymentEntryReference = typeof paymentEntryReferences.$inferSelect;
export type NewPaymentEntryReference = typeof paymentEntryReferences.$inferInsert;

