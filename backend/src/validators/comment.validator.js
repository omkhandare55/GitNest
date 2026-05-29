import { body } from 'express-validator';
import {
  hasMongoOperatorShape,
  sanitizePlainText,
} from '../utils/sanitizeInput.js';

const rejectMongoOperatorPayload = (value) => !hasMongoOperatorShape(value);

export const pullRequestCommentValidator = [
  body('body')
    .trim()
    .notEmpty().withMessage('Comment body is required')
    .isString().withMessage('Comment body must be a string')
    .custom(rejectMongoOperatorPayload).withMessage('Comment body contains invalid operators')
    .customSanitizer(sanitizePlainText)
    .notEmpty().withMessage('Comment body must contain safe text')
    .isLength({ max: 5000 }).withMessage('Comment body must not exceed 5000 characters'),

  body('type')
    .optional()
    .trim()
    .isIn(['general', 'review']).withMessage('Comment type must be general or review'),
];

export const pullRequestReviewValidator = [
  body('action')
    .trim()
    .notEmpty().withMessage('Review action is required')
    .isIn(['approve', 'changes_requested', 'comment'])
    .withMessage('Review action must be approve, changes_requested, or comment'),

  body('comment')
    .optional()
    .trim()
    .isString().withMessage('Review comment must be a string')
    .custom(rejectMongoOperatorPayload).withMessage('Review comment contains invalid operators')
    .customSanitizer(sanitizePlainText)
    .isLength({ max: 5000 }).withMessage('Review comment must not exceed 5000 characters'),
];
