# ERPNext Finance Module - Business Logic Flow Documentation

## Overview

This document explains how the ERPNext Finance module implements business logic following the standard accounting workflow. The system is organized into three main phases: **Configuration**, **Transactions**, and **Reporting**.

---

## Table of Contents

1. [Business Flow Overview](#business-flow-overview)
2. [Configuration Phase](#configuration-phase)
3. [Transaction Phase](#transaction-phase)
4. [Reporting Phase](#reporting-phase)
5. [Business Logic Implementation](#business-logic-implementation)
6. [Data Flow Diagram](#data-flow-diagram)
7. [API Endpoints Flow](#api-endpoints-flow)

---

## Business Flow Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    CONFIGURATION PHASE                       │
│  Company → Fiscal Year → Accounts → Cost Centers →          │
│  Tax Setup → Payment Setup → Finance Book                    │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    TRANSACTION PHASE                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Journal Entry│  │Payment Entry  │  │Sales Invoice │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│  ┌──────────────┐  ┌──────────────┐                        │
│  │Purchase Inv. │  │    Asset     │                        │
│  └──────────────┘  └──────────────┘                        │
└─────────────────────────────────────────────────────────────┘
                            ↓
                    GL Entries Created
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    REPORTING PHASE                          │
│  GL Entries → Bank Reconciliation → Budget →               │
│  Payment Reconciliation → Account Closing Balance →          │
│  Cost Center Allocation                                     │
└─────────────────────────────────────────────────────────────┘
```

---

## Configuration Phase

### 1. Company Setup
**Location:** `src/api/modules/v1/company/`

**Business Logic:**
- Creates company entity with default currency
- Validates company name uniqueness
- Sets up company-specific settings

**Code Flow:**
```typescript
POST /api/v1/companies
  → CompanyService.create()
    → CompanyValidation.validate()
    → CompanyRepository.create()
```

### 2. Fiscal Year
**Location:** `src/api/modules/v1/fiscalYear/`

**Business Logic:**
- Defines accounting period (start/end dates)
- Validates date ranges
- Auto-creates periods if enabled

**Code Flow:**
```typescript
POST /api/v1/fiscalYears
  → FiscalYearService.create()
    → FiscalYearBusinessLogic.validateDates()
    → FiscalYearRepository.create()
```

### 3. Chart of Accounts
**Location:** `src/api/modules/v1/accounts/`

**Business Logic:**
- Hierarchical account structure (Groups → Accounts)
- Validates account types and categories
- Maintains left-right tree structure (lft/rgt)
- Validates parent-child relationships

**Code Flow:**
```typescript
POST /api/v1/accounts
  → AccountService.create()
    → AccountBusinessLogic.validateAccountType()
    → AccountBusinessLogic.setParentAccount()
    → AccountBusinessLogic.updateTreeStructure()
    → AccountRepository.create()
```

**Key Functions:**
- `validateAccountType()` - Ensures account type matches root type
- `setParentAccount()` - Validates and sets parent account
- `updateTreeStructure()` - Maintains hierarchical structure

### 4. Cost Centers
**Location:** `src/api/modules/v1/costCenter/`

**Business Logic:**
- Organizes expenses by department/project
- Supports hierarchical structure
- Validates cost center assignments

**Code Flow:**
```typescript
POST /api/v1/costCenters
  → CostCenterService.create()
    → CostCenterBusinessLogic.validateStructure()
    → CostCenterRepository.create()
```

### 5. Tax Setup

#### Tax Categories
**Location:** `src/api/modules/v1/taxCategory/`

**Business Logic:**
- Defines tax classification
- Used for tax rule matching

#### Tax Rules
**Location:** `src/api/modules/v1/taxRule/`

**Business Logic:**
- Matches tax rules based on:
  - Customer/Supplier
  - Item
  - Location (billing/shipping)
  - Tax Category
  - Date range
- Priority-based selection
- Validates conflicting rules

**Code Flow:**
```typescript
POST /api/v1/taxRules
  → TaxRuleService.create()
    → TaxRuleBusinessLogic.findConflictingTaxRules()
    → TaxRuleBusinessLogic.validatePriority()
    → TaxRuleRepository.create()
```

**Key Functions:**
- `findConflictingTaxRules()` - Detects overlapping rules
- `validatePriority()` - Ensures unique priority

#### Tax Templates
**Location:** `src/api/modules/v1/salesTaxesAndChargesTemplate/` and `purchaseTaxesAndChargesTemplate/`

**Business Logic:**
- Defines tax calculation structure
- Supports multiple charge types:
  - On Net Total
  - On Previous Row Amount
  - On Previous Row Total
  - On Item Quantity
  - Actual

**Code Flow:**
```typescript
POST /api/v1/salesTaxesAndChargesTemplates
  → SalesTaxesAndChargesTemplateService.create()
    → SalesTaxesAndChargesTemplateBusinessLogic.calculateTaxes()
    → SalesTaxesAndChargesTemplateRepository.create()
```

### 6. Payment Setup

#### Payment Terms
**Location:** `src/api/modules/v1/paymentTerm/`

**Business Logic:**
- Defines payment schedules
- Calculates due dates based on invoice date
- Supports multiple installments

#### Mode of Payment
**Location:** `src/api/modules/v1/modeOfPayment/`

**Business Logic:**
- Links payment methods to bank accounts
- Validates account types (Bank, Cash, etc.)
- Sets default accounts per company

**Code Flow:**
```typescript
POST /api/v1/modeOfPayments
  → ModeOfPaymentService.create()
    → ModeOfPaymentService.getDefaultAccount()
    → ModeOfPaymentRepository.create()
```

### 7. Finance Book
**Location:** `src/api/modules/v1/financeBook/`

**Business Logic:**
- Multiple accounting books support
- Used for parallel accounting

---

## Transaction Phase

### 1. Journal Entry
**Location:** `src/api/modules/v1/journalEntry/`

**Business Logic:**
- **Double Entry Validation:** Total debits = Total credits
- **Account Validation:** Ensures accounts belong to company
- **Against Account Setting:** Automatically sets against accounts
- **Currency Handling:** Multi-currency support
- **Status Management:** Draft → Submitted → Cancelled

**Code Flow:**
```typescript
POST /api/v1/journalEntries
  → JournalEntryService.create()
    → JournalEntryValidation.validateDebitCredit()
    → JournalEntryBusinessLogic.setStandardAgainstAccount()
    → JournalEntryBusinessLogic.validateAccounts()
    → JournalEntryRepository.create()

POST /api/v1/journalEntries/:id/submit
  → JournalEntryService.submit()
    → JournalEntryBusinessLogic.createGLEntries()
    → GLEntryService.create()
```

**Key Functions:**
- `validateDebitCredit()` - Ensures balanced entries
- `setStandardAgainstAccount()` - Auto-sets against accounts
- `createGLEntries()` - Generates GL entries on submit

**Business Rules:**
1. Debit total must equal credit total
2. All accounts must belong to the same company
3. At least 2 accounts required
4. Cannot modify submitted entries

### 2. Payment Entry
**Location:** `src/api/modules/v1/paymentEntry/`

**Business Logic:**
- **Payment Types:** Pay (outgoing) / Receive (incoming)
- **Account Validation:** Paid From/Paid To account types
- **Reference Allocation:** Links to invoices/bills
- **Exchange Rate Handling:** Multi-currency transactions
- **Internal Transfer:** Between company accounts

**Code Flow:**
```typescript
POST /api/v1/paymentEntries
  → PaymentEntryService.create()
    → PaymentEntryValidation.validatePaymentAccounts()
    → PaymentEntryValidation.validateInternalTransferAccounts()
    → PaymentEntryValidation.validateReferences()
    → PaymentEntryBusinessLogic.setExchangeRates()
    → PaymentEntryRepository.create()

POST /api/v1/paymentEntries/:id/submit
  → PaymentEntryService.submit()
    → PaymentEntryBusinessLogic.createGLEntries()
    → PaymentEntryBusinessLogic.updateOutstandingAmounts()
```

**Key Functions:**
- `validatePaymentAccounts()` - Validates account types
- `validateInternalTransferAccounts()` - For internal transfers
- `validateReferences()` - Validates invoice/bill references
- `setExchangeRates()` - Handles currency conversion
- `updateOutstandingAmounts()` - Updates invoice outstanding

**Business Rules:**
1. Paid From/Paid To must be valid account types
2. References must exist and have outstanding amounts
3. Allocated amount cannot exceed outstanding amount
4. Exchange rates required for multi-currency

### 3. Sales Invoice
**Location:** `src/api/modules/v1/salesInvoice/`

**Business Logic:**
- **Item Validation:** Validates items and quantities
- **Tax Calculation:** Applies tax templates
- **Account Assignment:** Auto-assigns income accounts
- **Payment Terms:** Calculates due dates
- **Outstanding Tracking:** Tracks unpaid amounts

**Code Flow:**
```typescript
POST /api/v1/salesInvoices
  → SalesInvoiceService.create()
    → SalesInvoiceValidation.validateItems()
    → SalesInvoiceBusinessLogic.setIncomeAccount()
    → SalesInvoiceBusinessLogic.calculateTaxes()
    → SalesInvoiceBusinessLogic.applyPaymentTerms()
    → SalesInvoiceRepository.create()

POST /api/v1/salesInvoices/:id/submit
  → SalesInvoiceService.submit()
    → SalesInvoiceBusinessLogic.createGLEntries()
    → SalesInvoiceBusinessLogic.updateStock()
```

**Key Functions:**
- `setIncomeAccount()` - Auto-assigns income accounts
- `calculateTaxes()` - Applies tax templates
- `applyPaymentTerms()` - Sets due dates
- `createGLEntries()` - Generates GL entries

**Business Rules:**
1. Items must have valid income accounts
2. Tax templates must be valid
3. Debit To account must be Receivable type
4. Cannot submit without items

### 4. Purchase Invoice
**Location:** `src/api/modules/v1/purchaseInvoice/`

**Business Logic:**
- **Item Validation:** Validates items and quantities
- **Tax Calculation:** Applies purchase tax templates
- **Account Assignment:** Auto-assigns expense accounts
- **Payment Terms:** Calculates due dates
- **Outstanding Tracking:** Tracks unpaid amounts

**Code Flow:**
```typescript
POST /api/v1/purchaseInvoices
  → PurchaseInvoiceService.create()
    → PurchaseInvoiceValidation.validateItems()
    → PurchaseInvoiceBusinessLogic.setExpenseAccount()
    → PurchaseInvoiceBusinessLogic.calculateTaxes()
    → PurchaseInvoiceBusinessLogic.applyPaymentTerms()
    → PurchaseInvoiceRepository.create()

POST /api/v1/purchaseInvoices/:id/submit
  → PurchaseInvoiceService.submit()
    → PurchaseInvoiceBusinessLogic.createGLEntries()
    → PurchaseInvoiceBusinessLogic.updateStock()
```

**Key Functions:**
- `setExpenseAccount()` - Auto-assigns expense accounts
- `calculateTaxes()` - Applies tax templates
- `applyPaymentTerms()` - Sets due dates
- `createGLEntries()` - Generates GL entries

**Business Rules:**
1. Items must have valid expense accounts
2. Tax templates must be valid
3. Credit To account must be Payable type
4. Cannot submit without items

### 5. Asset
**Location:** `src/api/modules/v1/asset/`

**Business Logic:**
- **Depreciation Calculation:** Straight Line, Written Down Value
- **Asset Lifecycle:** Draft → Submitted → Depreciated → Sold/Scrapped
- **Cost Allocation:** Tracks purchase costs
- **Depreciation Schedule:** Auto-generates depreciation entries

**Code Flow:**
```typescript
POST /api/v1/assets
  → AssetService.create()
    → AssetBusinessLogic.validateAssetCategory()
    → AssetBusinessLogic.calculateDepreciation()
    → AssetRepository.create()

POST /api/v1/assets/:id/submit
  → AssetService.submit()
    → AssetBusinessLogic.createGLEntries()
    → AssetBusinessLogic.scheduleDepreciation()
```

**Key Functions:**
- `calculateDepreciation()` - Calculates depreciation amounts
- `scheduleDepreciation()` - Creates depreciation schedule
- `createGLEntries()` - Generates asset GL entries

---

## Reporting Phase

### 1. GL Entries (General Ledger)
**Location:** `src/api/modules/v1/glEntry/`

**Business Logic:**
- **Auto-Generation:** Created automatically on transaction submit
- **Double Entry:** Every debit has corresponding credit
- **Voucher Linking:** Links to source transactions
- **Filtering:** By date, account, cost center, etc.

**Code Flow:**
```typescript
# GL Entries are auto-created when transactions are submitted
Transaction.submit()
  → TransactionBusinessLogic.createGLEntries()
    → GLEntryService.create()
      → GLEntryRepository.create()

GET /api/v1/glEntries
  → GLEntryService.findAll()
    → GLEntryRepository.findWithFilters()
```

**Business Rules:**
1. GL entries are read-only (created by system)
2. Cannot manually create GL entries
3. Deleted when source transaction is cancelled

### 2. Bank Reconciliation
**Location:** `src/api/modules/v1/bankReconciliation/`

**Business Logic:**
- **Statement Matching:** Matches bank statement with GL entries
- **Reconciliation:** Marks entries as reconciled
- **Balance Calculation:** Calculates closing balance
- **Difference Handling:** Identifies discrepancies

**Code Flow:**
```typescript
POST /api/v1/bankReconciliations
  → BankReconciliationService.create()
    → BankReconciliationBusinessLogic.loadEntries()
    → BankReconciliationRepository.create()

POST /api/v1/bankReconciliations/:id/reconcile
  → BankReconciliationService.reconcileEntries()
    → BankReconciliationBusinessLogic.updateClearanceDates()
    → BankReconciliationRepository.update()
```

**Key Functions:**
- `loadEntries()` - Loads unreconciled entries
- `updateClearanceDates()` - Updates clearance dates
- `calculateBalance()` - Calculates reconciled balance

### 3. Budget
**Location:** `src/api/modules/v1/budget/`

**Business Logic:**
- **Budget Distribution:** Monthly, Quarterly, Yearly
- **Budget vs Actual:** Compares budgeted vs actual expenses
- **Budget Alerts:** Warns when budget exceeded
- **Cost Center Budgets:** Budgets per cost center

**Code Flow:**
```typescript
POST /api/v1/budgets
  → BudgetService.create()
    → BudgetBusinessLogic.distributeBudget()
    → BudgetRepository.create()

GET /api/v1/budgets/:id/vs-actual
  → BudgetService.getBudgetVsActual()
    → BudgetBusinessLogic.calculateActual()
    → BudgetBusinessLogic.compareWithBudget()
```

**Key Functions:**
- `distributeBudget()` - Distributes annual budget
- `calculateActual()` - Calculates actual expenses
- `compareWithBudget()` - Compares budget vs actual

### 4. Payment Reconciliation
**Location:** `src/api/modules/v1/paymentReconciliation/`

**Business Logic:**
- **Invoice Matching:** Matches invoices with payments
- **Allocation:** Allocates payments to invoices
- **Outstanding Calculation:** Calculates remaining outstanding
- **Exchange Gain/Loss:** Handles currency differences

**Code Flow:**
```typescript
POST /api/v1/paymentReconciliations
  → PaymentReconciliationService.create()
    → PaymentReconciliationBusinessLogic.loadInvoices()
    → PaymentReconciliationBusinessLogic.loadPayments()
    → PaymentReconciliationRepository.create()

POST /api/v1/paymentReconciliations/:id/reconcile
  → PaymentReconciliationService.reconcile()
    → PaymentReconciliationBusinessLogic.allocatePayments()
    → PaymentReconciliationBusinessLogic.createGLEntries()
```

**Key Functions:**
- `loadInvoices()` - Loads outstanding invoices
- `loadPayments()` - Loads unallocated payments
- `allocatePayments()` - Allocates payments to invoices
- `createGLEntries()` - Creates allocation GL entries

### 5. Account Closing Balance
**Location:** `src/api/modules/v1/accountClosingBalance/`

**Business Logic:**
- **Period Closing:** Closes accounts at period end
- **Balance Calculation:** Calculates closing balances
- **Opening Balance:** Sets next period opening balance

**Code Flow:**
```typescript
POST /api/v1/accountClosingBalances
  → AccountClosingBalanceService.create()
    → AccountClosingBalanceBusinessLogic.calculateBalance()
    → AccountClosingBalanceRepository.create()
```

### 6. Cost Center Allocation
**Location:** `src/api/modules/v1/costCenterAllocation/`

**Business Logic:**
- **Allocation Rules:** Allocates costs to cost centers
- **Percentage Based:** Allocates by percentage
- **Automatic Allocation:** Auto-allocates expenses

**Code Flow:**
```typescript
POST /api/v1/costCenterAllocations
  → CostCenterAllocationService.create()
    → CostCenterAllocationBusinessLogic.validatePercentages()
    → CostCenterAllocationRepository.create()

POST /api/v1/costCenterAllocations/:id/submit
  → CostCenterAllocationService.submit()
    → CostCenterAllocationBusinessLogic.allocateCosts()
    → CostCenterAllocationBusinessLogic.createGLEntries()
```

**Key Functions:**
- `validatePercentages()` - Ensures percentages sum to 100%
- `allocateCosts()` - Allocates costs to cost centers
- `createGLEntries()` - Creates allocation GL entries

---

## Business Logic Implementation

### Service Layer Pattern

All modules follow a consistent service layer pattern:

```
Controller → Service → Business Logic → Repository → Database
```

**Example: Journal Entry**

```typescript
// Controller
POST /api/v1/journalEntries
  ↓
// Service
JournalEntryService.create(data)
  ↓
// Validation
JournalEntryValidation.validate(data)
  ↓
// Business Logic
JournalEntryBusinessLogic.setStandardAgainstAccount(accounts)
JournalEntryBusinessLogic.validateAccounts(accounts)
  ↓
// Repository
JournalEntryRepository.create(data)
  ↓
// Database
INSERT INTO journal_entries ...
```

### Key Business Logic Functions

#### 1. Account Validation
```typescript
// Location: src/api/modules/v1/accounts/services/account.businessLogic.ts
validateAccountType(account: Account): boolean {
  // Ensures account type matches root type
  // Asset accounts → Asset root type
  // Income accounts → Income root type
  // etc.
}
```

#### 2. Tax Calculation
```typescript
// Location: src/api/modules/v1/salesInvoice/services/salesInvoice.businessLogic.ts
calculateTaxes(items: Item[], taxTemplate: TaxTemplate): TaxAmount {
  // Applies tax template to items
  // Calculates tax on net total
  // Handles multiple tax rows
}
```

#### 3. GL Entry Generation
```typescript
// Location: src/api/modules/v1/journalEntry/services/journalEntry.businessLogic.ts
createGLEntries(entry: JournalEntry): GLEntry[] {
  // Creates GL entries for each account
  // Ensures double entry
  // Links to source voucher
}
```

#### 4. Outstanding Amount Calculation
```typescript
// Location: src/api/modules/v1/paymentEntry/services/paymentEntry.businessLogic.ts
updateOutstandingAmounts(references: Reference[]): void {
  // Updates invoice outstanding amounts
  // After payment allocation
  // Maintains accurate balances
}
```

---

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER REQUEST                            │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│                      API CONTROLLER                             │
│  - Validates request format                                      │
│  - Extracts authentication                                       │
│  - Calls service layer                                          │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│                      SERVICE LAYER                              │
│  - Orchestrates business logic                                  │
│  - Handles transactions                                         │
│  - Manages errors                                               │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│                   VALIDATION LAYER                              │
│  - Validates input data                                         │
│  - Checks business rules                                        │
│  - Validates relationships                                      │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│                  BUSINESS LOGIC LAYER                           │
│  - Applies business rules                                      │
│  - Calculates values                                            │
│  - Sets defaults                                                │
│  - Generates GL entries                                         │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│                    REPOSITORY LAYER                             │
│  - Database operations                                          │
│  - Query building                                               │
│  - Data mapping                                                 │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│                      DATABASE                                    │
│  - PostgreSQL                                                   │
│  - Drizzle ORM                                                  │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│                    RESPONSE                                      │
│  - Success/Error                                                │
│  - Data/Message                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## API Endpoints Flow

### Complete Transaction Flow Example: Sales Invoice

```
1. CREATE SALES INVOICE
   POST /api/v1/salesInvoices
   ├─ Validate items
   ├─ Set income accounts
   ├─ Calculate taxes
   ├─ Apply payment terms
   └─ Save as Draft

2. SUBMIT SALES INVOICE
   POST /api/v1/salesInvoices/:id/submit
   ├─ Validate all requirements
   ├─ Create GL Entries:
   │  ├─ Debit: Accounts Receivable
   │  └─ Credit: Income Account
   ├─ Update stock (if applicable)
   └─ Mark as Submitted

3. CREATE PAYMENT ENTRY
   POST /api/v1/paymentEntries
   ├─ Link to Sales Invoice
   ├─ Allocate payment amount
   └─ Save as Draft

4. SUBMIT PAYMENT ENTRY
   POST /api/v1/paymentEntries/:id/submit
   ├─ Create GL Entries:
   │  ├─ Debit: Bank Account
   │  └─ Credit: Accounts Receivable
   ├─ Update invoice outstanding
   └─ Mark as Submitted

5. RECONCILE PAYMENT
   POST /api/v1/paymentReconciliations/:id/reconcile
   ├─ Match invoices with payments
   ├─ Allocate payments
   └─ Create allocation GL entries
```

---

## Key Business Rules Summary

### 1. Double Entry Accounting
- Every transaction must have balanced debits and credits
- Total debits = Total credits
- Enforced at Journal Entry, Payment Entry, Invoice levels

### 2. Account Type Validation
- Accounts must match their root type
- Asset accounts → Asset transactions
- Income accounts → Income transactions
- Expense accounts → Expense transactions

### 3. Status Management
- Draft → Submitted → Cancelled
- Cannot modify submitted transactions
- Cancelled transactions reverse GL entries

### 4. Outstanding Amount Tracking
- Invoices track outstanding amounts
- Payments reduce outstanding amounts
- Cannot allocate more than outstanding

### 5. GL Entry Generation
- GL entries created automatically on submit
- Cannot manually create GL entries
- GL entries deleted when transaction cancelled

### 6. Multi-Currency Support
- Exchange rates required for foreign currency
- Base amounts calculated automatically
- Exchange gain/loss tracked

---

## Testing the Flow

### 1. Seed Database
```bash
npm run db:seed
```

This creates:
- 1 Company
- 2 Users
- 20 Accounts
- 3 Cost Centers
- Complete tax setup
- Sample transactions
- Sample reports

### 2. Test Configuration Phase
```bash
# Get companies
GET /api/v1/companies

# Get accounts tree
GET /api/v1/accounts/tree?companyId=xxx

# Get cost centers
GET /api/v1/costCenters
```

### 3. Test Transaction Phase
```bash
# Create journal entry
POST /api/v1/journalEntries
# Submit journal entry
POST /api/v1/journalEntries/:id/submit

# Create payment entry
POST /api/v1/paymentEntries
# Submit payment entry
POST /api/v1/paymentEntries/:id/submit
```

### 4. Test Reporting Phase
```bash
# Get GL entries
GET /api/v1/glEntries?companyId=xxx&fromDate=xxx&toDate=xxx

# Create bank reconciliation
POST /api/v1/bankReconciliations

# Get budget vs actual
GET /api/v1/budgets/:id/vs-actual
```

---

## File Structure

```
src/api/modules/v1/
├── accounts/
│   ├── services/
│   │   ├── account.service.ts
│   │   ├── account.businessLogic.ts
│   │   └── account.validation.ts
│   └── routes/
│       └── account.routes.ts
├── journalEntry/
│   ├── services/
│   │   ├── journalEntry.service.ts
│   │   ├── journalEntry.businessLogic.ts
│   │   └── journalEntry.validation.ts
│   └── routes/
│       └── journalEntry.routes.ts
├── paymentEntry/
├── salesInvoice/
├── purchaseInvoice/
├── asset/
└── ... (other modules)
```

---

## Conclusion

The ERPNext Finance module implements a complete accounting system following standard accounting principles:

1. **Configuration First:** Setup company, accounts, and master data
2. **Transaction Processing:** Create and submit transactions
3. **Automatic GL Generation:** GL entries created on submit
4. **Reporting & Analysis:** Generate reports and reconciliations

All business logic is centralized in service layers, making the system:
- **Maintainable:** Clear separation of concerns
- **Testable:** Business logic isolated from database
- **Extensible:** Easy to add new features
- **Reliable:** Consistent validation and error handling

---

## Related Files

- **Business Flow Diagram:** `BUSINESS_WORKFLOW_DIAGRAM.html`
- **Seed Script:** `src/db/seed/seedAll.ts`
- **API Routes:** `src/app.ts`
- **Database Schema:** `src/db/schema/`

---

*Last Updated: December 2024*



