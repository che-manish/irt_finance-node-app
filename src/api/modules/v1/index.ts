import { Router } from 'express';
import accountsRouter from './accounts/routes/account.routes';
import journalEntryRouter from './journalEntry/routes/journalEntry.routes';
import paymentEntryRouter from './paymentEntry/routes/paymentEntry.routes';
import salesInvoiceRouter from './salesInvoice/routes/salesInvoice.routes';
import purchaseInvoiceRouter from './purchaseInvoice/routes/purchaseInvoice.routes';
import assetRouter from './asset/routes/asset.routes';
import companyRouter from './company/routes/company.routes';
import costCenterRouter from './costCenter/routes/costCenter.routes';
import fiscalYearRouter from './fiscalYear/routes/fiscalYear.routes';
import glEntryRouter from './glEntry/routes/glEntry.routes';
import authRouter from './auth/routes/auth.routes';
import logRouter from './logs/routes/log.routes';
import bankAccountRouter from './bankAccount/routes/bankAccount.routes';
import bankReconciliationRouter from './bankReconciliation/routes/bankReconciliation.routes';
import budgetRouter from './budget/routes/budget.routes';
import paymentReconciliationRouter from './paymentReconciliation/routes/paymentReconciliation.routes';
import paymentTermRouter from './paymentTerm/routes/paymentTerm.routes';
import modeOfPaymentRouter from './modeOfPayment/routes/modeOfPayment.routes';
import financeBookRouter from './financeBook/routes/financeBook.routes';
import taxCategoryRouter from './taxCategory/routes/taxCategory.routes';
import taxRuleRouter from './taxRule/routes/taxRule.routes';
import costCenterAllocationRouter from './costCenterAllocation/routes/costCenterAllocation.routes';
import accountClosingBalanceRouter from './accountClosingBalance/routes/accountClosingBalance.routes';
import salesTaxesAndChargesTemplateRouter from './salesTaxesAndChargesTemplate/routes/salesTaxesAndChargesTemplate.routes';
import purchaseTaxesAndChargesTemplateRouter from './purchaseTaxesAndChargesTemplate/routes/purchaseTaxesAndChargesTemplate.routes';

const router = Router();

// Auth routes (public)
router.use('/auth', authRouter);

// Logging routes (optional auth)
router.use('/logs', logRouter);

// Core modules (protected)
router.use('/companies', companyRouter);
router.use('/costCenters', costCenterRouter);
router.use('/fiscalYears', fiscalYearRouter);
router.use('/glEntries', glEntryRouter);

// Submodules (protected)
router.use('/bankAccounts', bankAccountRouter);
router.use('/bankReconciliations', bankReconciliationRouter);
router.use('/budgets', budgetRouter);
router.use('/paymentReconciliations', paymentReconciliationRouter);
router.use('/paymentTerms', paymentTermRouter);
router.use('/modeOfPayments', modeOfPaymentRouter);
router.use('/financeBooks', financeBookRouter);
router.use('/taxCategories', taxCategoryRouter);
router.use('/taxRules', taxRuleRouter);
router.use('/costCenterAllocations', costCenterAllocationRouter);
router.use('/accountClosingBalances', accountClosingBalanceRouter);
router.use('/salesTaxesAndChargesTemplates', salesTaxesAndChargesTemplateRouter);
router.use('/purchaseTaxesAndChargesTemplates', purchaseTaxesAndChargesTemplateRouter);

// Account routes (protected)
router.use('/accounts', accountsRouter);

// Journal Entry routes (protected)
router.use('/journalEntries', journalEntryRouter);

// Payment Entry routes (protected)
router.use('/paymentEntries', paymentEntryRouter);

// Sales Invoice routes (protected)
router.use('/salesInvoices', salesInvoiceRouter);

// Purchase Invoice routes (protected)
router.use('/purchaseInvoices', purchaseInvoiceRouter);

// Asset routes (protected)
router.use('/assets', assetRouter);

export default router;

