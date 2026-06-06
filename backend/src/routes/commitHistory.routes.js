import express from 'express';

import { protect } from '../middleware/authMiddleware.js';

import {
  fetchCommitHistory,
  compareBranches,
} from '../controllers/commitHistory.controller.js';

const router = express.Router();

router.get(
  '/:repoName/commits',
  protect,
  fetchCommitHistory
);

router.get(
  '/:repoName/compare',
  protect,
  compareBranches
);

export default router;
