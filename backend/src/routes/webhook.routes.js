import express from 'express';
import {
  createWebhook,
  getUserWebhooks,
  getWebhook,
  updateWebhook,
  deleteWebhook,
} from '../controllers/webhook.controller.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getUserWebhooks)
  .post(createWebhook);

router.route('/:id')
  .get(getWebhook)
  .put(updateWebhook)
  .delete(deleteWebhook);

export default router;
