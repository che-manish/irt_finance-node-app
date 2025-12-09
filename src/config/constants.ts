export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ACCOUNT_ROOT_TYPES = {
  ASSET: 'Asset',
  LIABILITY: 'Liability',
  INCOME: 'Income',
  EXPENSE: 'Expense',
  EQUITY: 'Equity',
} as const;

export const ACCOUNT_REPORT_TYPES = {
  BALANCE_SHEET: 'Balance Sheet',
  PROFIT_AND_LOSS: 'Profit and Loss',
} as const;

export const JOURNAL_ENTRY_TYPES = {
  JOURNAL_ENTRY: 'Journal Entry',
  INTER_COMPANY_JOURNAL_ENTRY: 'Inter Company Journal Entry',
  BANK_ENTRY: 'Bank Entry',
  CASH_ENTRY: 'Cash Entry',
  CREDIT_CARD_ENTRY: 'Credit Card Entry',
  DEBIT_NOTE: 'Debit Note',
  CREDIT_NOTE: 'Credit Note',
  CONTRA_ENTRY: 'Contra Entry',
  OPENING_ENTRY: 'Opening Entry',
  DEPRECIATION_ENTRY: 'Depreciation Entry',
} as const;

export const PAYMENT_ENTRY_TYPES = {
  PAY: 'Pay',
  RECEIVE: 'Receive',
  INTERNAL_TRANSFER: 'Internal Transfer',
} as const;

export const DOCUMENT_STATUS = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  CANCELLED: 'Cancelled',
} as const;

