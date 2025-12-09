import { Router } from 'express';
import { journalEntryController } from '../controllers/journalEntry.controller';
import { validate } from '../../../../../shared/middleware/validation';
import { authenticate } from '../../../../../shared/middleware/auth';
import {
  createJournalEntrySchema,
  updateJournalEntrySchema,
  getJournalEntryParamsSchema,
} from '../validators/journalEntry.validator';

const router = Router();

// All journal entry routes require authentication
router.use(authenticate);

// Get all journal entries
router.get(
  '/',
  journalEntryController.getAllJournalEntries.bind(journalEntryController)
);

// Get journal entry by ID
router.get(
  '/:id',
  validate({ params: getJournalEntryParamsSchema }),
  journalEntryController.getJournalEntryById.bind(journalEntryController)
);

// Create journal entry
router.post(
  '/',
  validate({ body: createJournalEntrySchema }),
  journalEntryController.createJournalEntry.bind(journalEntryController)
);

// Update journal entry
router.put(
  '/:id',
  validate({ params: getJournalEntryParamsSchema, body: updateJournalEntrySchema }),
  journalEntryController.updateJournalEntry.bind(journalEntryController)
);

// Delete journal entry (soft delete)
router.delete(
  '/:id',
  validate({ params: getJournalEntryParamsSchema }),
  journalEntryController.deleteJournalEntry.bind(journalEntryController)
);

// Submit journal entry
router.post(
  '/:id/submit',
  validate({ params: getJournalEntryParamsSchema }),
  journalEntryController.submitJournalEntry.bind(journalEntryController)
);

// Cancel journal entry
router.post(
  '/:id/cancel',
  validate({ params: getJournalEntryParamsSchema }),
  journalEntryController.cancelJournalEntry.bind(journalEntryController)
);

export default router;

