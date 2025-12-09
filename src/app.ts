import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config/env';
import { errorHandler, notFoundHandler } from './shared/middleware/error-handler';
import { apiLogger } from './shared/middleware/apiLogger';
import apiRouter from './api';

const app: Application = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: config.cors.origin,
  credentials: true,
}));

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging middleware
if (config.env === 'development') {
  app.use(morgan('dev'));
}

// MANDATORY API logging middleware - logs ALL API requests and responses to database
// This must be applied before routes to capture all requests
// Applied globally to ensure no API call is missed
app.use(apiLogger);

// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: config.env,
  });
});

// API routes info endpoint - shows all available routes
app.get('/api/routes', (_req: Request, res: Response) => {
  const routes = [
    // Auth (Public)
    { method: 'POST', path: '/api/v1/auth/login', description: 'Login user', auth: false },
    { method: 'POST', path: '/api/v1/auth/register', description: 'Register new user', auth: false },
    { method: 'POST', path: '/api/v1/auth/verify-token', description: 'Verify JWT token', auth: false },
    { method: 'GET', path: '/api/v1/auth/me', description: 'Get current user', auth: true },
    // Client Logging
    { method: 'POST', path: '/api/v1/logs/client-error', description: 'Log client error', auth: false },
    { method: 'POST', path: '/api/v1/logs/client-event', description: 'Log client event', auth: false },
    // Accounts (Protected)
    { method: 'GET', path: '/api/v1/accounts', description: 'Get all accounts', auth: true },
    { method: 'GET', path: '/api/v1/accounts/tree', description: 'Get account tree', auth: true },
    { method: 'GET', path: '/api/v1/accounts/:id', description: 'Get account by ID', auth: true },
    { method: 'POST', path: '/api/v1/accounts', description: 'Create account', auth: true },
    { method: 'PUT', path: '/api/v1/accounts/:id', description: 'Update account', auth: true },
    { method: 'DELETE', path: '/api/v1/accounts/:id', description: 'Delete account (soft delete)', auth: true },
    // Journal Entries (Protected)
    { method: 'GET', path: '/api/v1/journalEntries', description: 'Get all journal entries', auth: true },
    { method: 'GET', path: '/api/v1/journalEntries/:id', description: 'Get journal entry by ID', auth: true },
    { method: 'POST', path: '/api/v1/journalEntries', description: 'Create journal entry', auth: true },
    { method: 'PUT', path: '/api/v1/journalEntries/:id', description: 'Update journal entry', auth: true },
    { method: 'DELETE', path: '/api/v1/journalEntries/:id', description: 'Delete journal entry (soft delete)', auth: true },
    { method: 'POST', path: '/api/v1/journalEntries/:id/submit', description: 'Submit journal entry', auth: true },
    { method: 'POST', path: '/api/v1/journalEntries/:id/cancel', description: 'Cancel journal entry', auth: true },
    // Payment Entries (Protected)
    { method: 'GET', path: '/api/v1/paymentEntries', description: 'Get all payment entries', auth: true },
    { method: 'GET', path: '/api/v1/paymentEntries/:id', description: 'Get payment entry by ID', auth: true },
    { method: 'POST', path: '/api/v1/paymentEntries', description: 'Create payment entry', auth: true },
    { method: 'PUT', path: '/api/v1/paymentEntries/:id', description: 'Update payment entry', auth: true },
    { method: 'DELETE', path: '/api/v1/paymentEntries/:id', description: 'Delete payment entry (soft delete)', auth: true },
    { method: 'POST', path: '/api/v1/paymentEntries/:id/submit', description: 'Submit payment entry', auth: true },
    { method: 'POST', path: '/api/v1/paymentEntries/:id/cancel', description: 'Cancel payment entry', auth: true },
    // Sales Invoices (Protected)
    { method: 'GET', path: '/api/v1/salesInvoices', description: 'Get all sales invoices', auth: true },
    { method: 'GET', path: '/api/v1/salesInvoices/:id', description: 'Get sales invoice by ID', auth: true },
    { method: 'POST', path: '/api/v1/salesInvoices', description: 'Create sales invoice', auth: true },
    { method: 'PUT', path: '/api/v1/salesInvoices/:id', description: 'Update sales invoice', auth: true },
    { method: 'DELETE', path: '/api/v1/salesInvoices/:id', description: 'Delete sales invoice (soft delete)', auth: true },
    { method: 'POST', path: '/api/v1/salesInvoices/:id/submit', description: 'Submit sales invoice', auth: true },
    { method: 'POST', path: '/api/v1/salesInvoices/:id/cancel', description: 'Cancel sales invoice', auth: true },
    // Purchase Invoices (Protected)
    { method: 'GET', path: '/api/v1/purchaseInvoices', description: 'Get all purchase invoices', auth: true },
    { method: 'GET', path: '/api/v1/purchaseInvoices/:id', description: 'Get purchase invoice by ID', auth: true },
    { method: 'POST', path: '/api/v1/purchaseInvoices', description: 'Create purchase invoice', auth: true },
    { method: 'PUT', path: '/api/v1/purchaseInvoices/:id', description: 'Update purchase invoice', auth: true },
    { method: 'DELETE', path: '/api/v1/purchaseInvoices/:id', description: 'Delete purchase invoice (soft delete)', auth: true },
    { method: 'POST', path: '/api/v1/purchaseInvoices/:id/submit', description: 'Submit purchase invoice', auth: true },
    { method: 'POST', path: '/api/v1/purchaseInvoices/:id/cancel', description: 'Cancel purchase invoice', auth: true },
    // Budget (Protected)
    { method: 'GET', path: '/api/v1/budgets', description: 'Get all budgets', auth: true },
    { method: 'GET', path: '/api/v1/budgets/:id', description: 'Get budget by ID', auth: true },
    { method: 'POST', path: '/api/v1/budgets', description: 'Create budget', auth: true },
    { method: 'PUT', path: '/api/v1/budgets/:id', description: 'Update budget', auth: true },
    { method: 'DELETE', path: '/api/v1/budgets/:id', description: 'Delete budget (soft delete)', auth: true },
    { method: 'POST', path: '/api/v1/budgets/:id/submit', description: 'Submit budget', auth: true },
    { method: 'POST', path: '/api/v1/budgets/:id/cancel', description: 'Cancel budget', auth: true },
    // Payment Reconciliation (Protected)
    { method: 'GET', path: '/api/v1/paymentReconciliations', description: 'Get all payment reconciliations', auth: true },
    { method: 'GET', path: '/api/v1/paymentReconciliations/:id', description: 'Get payment reconciliation by ID', auth: true },
    { method: 'POST', path: '/api/v1/paymentReconciliations', description: 'Create payment reconciliation', auth: true },
    { method: 'PUT', path: '/api/v1/paymentReconciliations/:id', description: 'Update payment reconciliation', auth: true },
    { method: 'DELETE', path: '/api/v1/paymentReconciliations/:id', description: 'Delete payment reconciliation (soft delete)', auth: true },
    { method: 'POST', path: '/api/v1/paymentReconciliations/:id/reconcile', description: 'Reconcile payment reconciliation', auth: true },
    // Payment Terms (Protected)
    { method: 'GET', path: '/api/v1/paymentTerms', description: 'Get all payment terms', auth: true },
    { method: 'GET', path: '/api/v1/paymentTerms/:id', description: 'Get payment term by ID', auth: true },
    { method: 'POST', path: '/api/v1/paymentTerms', description: 'Create payment term', auth: true },
    { method: 'PUT', path: '/api/v1/paymentTerms/:id', description: 'Update payment term', auth: true },
    { method: 'DELETE', path: '/api/v1/paymentTerms/:id', description: 'Delete payment term (soft delete)', auth: true },
    // Mode of Payment (Protected)
    { method: 'GET', path: '/api/v1/modeOfPayments', description: 'Get all modes of payment', auth: true },
    { method: 'GET', path: '/api/v1/modeOfPayments/:id', description: 'Get mode of payment by ID', auth: true },
    { method: 'POST', path: '/api/v1/modeOfPayments', description: 'Create mode of payment', auth: true },
    { method: 'PUT', path: '/api/v1/modeOfPayments/:id', description: 'Update mode of payment', auth: true },
    { method: 'DELETE', path: '/api/v1/modeOfPayments/:id', description: 'Delete mode of payment (soft delete)', auth: true },
    // Finance Book (Protected)
    { method: 'GET', path: '/api/v1/financeBooks', description: 'Get all finance books', auth: true },
    { method: 'GET', path: '/api/v1/financeBooks/:id', description: 'Get finance book by ID', auth: true },
    { method: 'POST', path: '/api/v1/financeBooks', description: 'Create finance book', auth: true },
    { method: 'PUT', path: '/api/v1/financeBooks/:id', description: 'Update finance book', auth: true },
    { method: 'DELETE', path: '/api/v1/financeBooks/:id', description: 'Delete finance book (soft delete)', auth: true },
    // Tax Category (Protected)
    { method: 'GET', path: '/api/v1/taxCategories', description: 'Get all tax categories', auth: true },
    { method: 'GET', path: '/api/v1/taxCategories/:id', description: 'Get tax category by ID', auth: true },
    { method: 'POST', path: '/api/v1/taxCategories', description: 'Create tax category', auth: true },
    { method: 'PUT', path: '/api/v1/taxCategories/:id', description: 'Update tax category', auth: true },
    { method: 'DELETE', path: '/api/v1/taxCategories/:id', description: 'Delete tax category (soft delete)', auth: true },
    // Tax Rule (Protected)
    { method: 'GET', path: '/api/v1/taxRules', description: 'Get all tax rules', auth: true },
    { method: 'GET', path: '/api/v1/taxRules/:id', description: 'Get tax rule by ID', auth: true },
    { method: 'POST', path: '/api/v1/taxRules', description: 'Create tax rule', auth: true },
    { method: 'PUT', path: '/api/v1/taxRules/:id', description: 'Update tax rule', auth: true },
    { method: 'DELETE', path: '/api/v1/taxRules/:id', description: 'Delete tax rule (soft delete)', auth: true },
    // Cost Center Allocation (Protected)
    { method: 'GET', path: '/api/v1/costCenterAllocations', description: 'Get all cost center allocations', auth: true },
    { method: 'GET', path: '/api/v1/costCenterAllocations/:id', description: 'Get cost center allocation by ID', auth: true },
    { method: 'POST', path: '/api/v1/costCenterAllocations', description: 'Create cost center allocation', auth: true },
    { method: 'PUT', path: '/api/v1/costCenterAllocations/:id', description: 'Update cost center allocation', auth: true },
    { method: 'POST', path: '/api/v1/costCenterAllocations/:id/submit', description: 'Submit cost center allocation', auth: true },
    { method: 'POST', path: '/api/v1/costCenterAllocations/:id/cancel', description: 'Cancel cost center allocation', auth: true },
    { method: 'DELETE', path: '/api/v1/costCenterAllocations/:id', description: 'Delete cost center allocation (soft delete)', auth: true },
    // Account Closing Balance (Protected)
    { method: 'GET', path: '/api/v1/accountClosingBalances', description: 'Get all account closing balances', auth: true },
    { method: 'GET', path: '/api/v1/accountClosingBalances/:id', description: 'Get account closing balance by ID', auth: true },
    { method: 'POST', path: '/api/v1/accountClosingBalances', description: 'Create account closing balance', auth: true },
    { method: 'PUT', path: '/api/v1/accountClosingBalances/:id', description: 'Update account closing balance', auth: true },
    { method: 'DELETE', path: '/api/v1/accountClosingBalances/:id', description: 'Delete account closing balance (soft delete)', auth: true },
    // Sales Taxes and Charges Template (Protected)
    { method: 'GET', path: '/api/v1/salesTaxesAndChargesTemplates', description: 'Get all sales taxes and charges templates', auth: true },
    { method: 'GET', path: '/api/v1/salesTaxesAndChargesTemplates/:id', description: 'Get sales taxes and charges template by ID', auth: true },
    { method: 'POST', path: '/api/v1/salesTaxesAndChargesTemplates', description: 'Create sales taxes and charges template', auth: true },
    { method: 'PUT', path: '/api/v1/salesTaxesAndChargesTemplates/:id', description: 'Update sales taxes and charges template', auth: true },
    { method: 'DELETE', path: '/api/v1/salesTaxesAndChargesTemplates/:id', description: 'Delete sales taxes and charges template (soft delete)', auth: true },
  ];

  res.status(200).json({
    success: true,
    data: routes,
    message: 'All available API routes',
    meta: {
      total: routes.length,
      version: config.api.version,
      prefix: config.api.prefix,
    },
  });
});

// API routes
app.use(config.api.prefix, apiRouter);


// 404 handler (must be before error handler)
app.use(notFoundHandler);

// Global error handling middleware (must be last)
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  errorHandler(err, req, res, next);
});

export default app;
