import { pgTable, varchar, timestamp, date, decimal, boolean, text, integer } from 'drizzle-orm/pg-core';
import { createId } from '@paralleldrive/cuid2';
import { companies } from './company';
import { accounts } from './account';
import { costCenters } from './costCenter';

export const assets = pgTable('assets', {
  id: varchar('id', { length: 255 }).primaryKey().$defaultFn(() => createId()),
  namingSeries: varchar('naming_series', { length: 50 }),
  itemCode: varchar('item_code', { length: 255 }).notNull(), // Item ID
  itemName: varchar('item_name', { length: 255 }),
  assetName: varchar('asset_name', { length: 255 }).notNull(),
  assetCategory: varchar('asset_category', { length: 255 }), // Asset Category ID
  companyId: varchar('company_id', { length: 255 }).notNull().references(() => companies.id),
  location: varchar('location', { length: 255 }), // Location ID
  status: varchar('status', { length: 50 }).default('Draft'), // Draft, Submitted, Cancelled, Partially Depreciated, Fully Depreciated, Sold, Scrapped
  assetOwner: varchar('asset_owner', { length: 50 }).default('Company'), // Company, Supplier, Customer
  assetOwnerCompany: varchar('asset_owner_company', { length: 255 }).references(() => companies.id),
  supplier: varchar('supplier', { length: 255 }), // Supplier ID
  customer: varchar('customer', { length: 255 }), // Customer ID
  custodian: varchar('custodian', { length: 255 }), // Employee ID
  costCenterId: varchar('cost_center_id', { length: 255 }).references(() => costCenters.id),
  department: varchar('department', { length: 255 }),
  // Purchase Details
  purchaseDate: date('purchase_date').notNull(),
  availableForUseDate: date('available_for_use_date'),
  purchaseInvoice: varchar('purchase_invoice', { length: 255 }), // Reference to Purchase Invoice
  purchaseInvoiceItem: varchar('purchase_invoice_item', { length: 255 }),
  purchaseReceipt: varchar('purchase_receipt', { length: 255 }), // Reference to Purchase Receipt
  purchaseReceiptItem: varchar('purchase_receipt_item', { length: 255 }),
  netPurchaseAmount: decimal('net_purchase_amount', { precision: 20, scale: 2 }).default('0'),
  purchaseAmount: decimal('purchase_amount', { precision: 20, scale: 2 }).default('0'),
  additionalAssetCost: decimal('additional_asset_cost', { precision: 20, scale: 2 }).default('0'),
  totalAssetCost: decimal('total_asset_cost', { precision: 20, scale: 2 }).default('0'),
  assetQuantity: integer('asset_quantity').default(1),
  // Depreciation Details
  calculateDepreciation: boolean('calculate_depreciation').default(false),
  depreciationMethod: varchar('depreciation_method', { length: 50 }), // Straight Line, Double Declining Balance, Manual
  frequencyOfDepreciation: integer('frequency_of_depreciation'), // Months
  totalNumberOfDepreciations: integer('total_number_of_depreciations'),
  nextDepreciationDate: date('next_depreciation_date'),
  valueAfterDepreciation: decimal('value_after_depreciation', { precision: 20, scale: 2 }).default('0'),
  openingAccumulatedDepreciation: decimal('opening_accumulated_depreciation', { precision: 20, scale: 2 }).default('0'),
  openingNumberOfBookedDepreciations: integer('opening_number_of_booked_depreciations').default(0),
  isFullyDepreciated: boolean('is_fully_depreciated').default(false),
  // Asset Type Flags
  isExistingAsset: boolean('is_existing_asset').default(false),
  isCompositeAsset: boolean('is_composite_asset').default(false),
  isCompositeComponent: boolean('is_composite_component').default(false),
  // Disposal
  disposalDate: date('disposal_date'),
  journalEntryForScrap: varchar('journal_entry_for_scrap', { length: 255 }), // Reference to Journal Entry
  // Insurance
  policyNumber: varchar('policy_number', { length: 255 }),
  insurer: varchar('insurer', { length: 255 }),
  insuredValue: decimal('insured_value', { precision: 20, scale: 2 }),
  insuranceStartDate: date('insurance_start_date'),
  insuranceEndDate: date('insurance_end_date'),
  comprehensiveInsurance: varchar('comprehensive_insurance', { length: 255 }),
  // Other
  maintenanceRequired: boolean('maintenance_required').default(false),
  remarks: text('remarks'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: varchar('created_by', { length: 255 }),
  updatedBy: varchar('updated_by', { length: 255 }),
});

export type Asset = typeof assets.$inferSelect;
export type NewAsset = typeof assets.$inferInsert;

