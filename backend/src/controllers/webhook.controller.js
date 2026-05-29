import mongoose from 'mongoose';
import Webhook from '../models/Webhook.model.js';
import Repository from '../models/Repository.model.js';
import asyncHandler from '../utils/asyncHandler.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/responseHandlers.js';
import { WEBHOOK_EVENTS_LIST } from '../constants/webhookEventTypes.js';
import paginate, { buildPaginationMeta } from '../utils/paginate.js';

export const createWebhook = asyncHandler(async (req, res, next) => {
  const { repositoryId, url, secret, events } = req.body;

  if (!repositoryId || !url || !events || events.length === 0) {
    return next(new AppError('Repository ID, URL, and at least one event are required', 400));
  }

  const repo = await Repository.findById(repositoryId);
  if (!repo) {
    return next(new AppError('Repository not found', 404));
  }

  if (repo.owner.toString() !== req.user.id) {
    return next(new AppError('Not authorized to manage webhooks for this repository', 403));
  }

  const invalidEvents = events.filter((e) => !WEBHOOK_EVENTS_LIST.includes(e));
  if (invalidEvents.length > 0) {
    return next(new AppError(`Invalid event types: ${invalidEvents.join(', ')}`, 400));
  }

  const webhook = await Webhook.create({
    repository: repositoryId,
    owner: req.user.id,
    url,
    secret: secret || null,
    events,
  });

  sendSuccess(res, 201, webhook, 'Webhook created successfully');
});

export const getUserWebhooks = asyncHandler(async (req, res, next) => {
  const { page, limit, skip } = paginate(req.query.page, req.query.limit);

  const filter = { owner: req.user.id };
  if (req.query.repositoryId) {
    filter.repository = req.query.repositoryId;
  }

  const [webhooks, totalCount] = await Promise.all([
    Webhook.find(filter)
      .populate('repository', 'name')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 }),
    Webhook.countDocuments(filter),
  ]);

  const pagination = buildPaginationMeta(page, limit, totalCount);

  sendSuccess(res, 200, { webhooks, pagination });
});

export const getWebhook = asyncHandler(async (req, res, next) => {
  const webhook = await Webhook.findById(req.params.id).populate('repository', 'name');

  if (!webhook) {
    return next(new AppError('Webhook not found', 404));
  }

  if (webhook.owner.toString() !== req.user.id) {
    return next(new AppError('Not authorized', 403));
  }

  sendSuccess(res, 200, webhook);
});

export const updateWebhook = asyncHandler(async (req, res, next) => {
  const webhook = await Webhook.findById(req.params.id);

  if (!webhook) {
    return next(new AppError('Webhook not found', 404));
  }

  if (webhook.owner.toString() !== req.user.id) {
    return next(new AppError('Not authorized', 403));
  }

  const { url, secret, events, active } = req.body;

  if (url !== undefined) webhook.url = url;
  if (secret !== undefined) webhook.secret = secret;
  if (events !== undefined) {
    const invalidEvents = events.filter((e) => !WEBHOOK_EVENTS_LIST.includes(e));
    if (invalidEvents.length > 0) {
      return next(new AppError(`Invalid event types: ${invalidEvents.join(', ')}`, 400));
    }
    webhook.events = events;
  }
  if (active !== undefined) webhook.active = active;

  await webhook.save();

  sendSuccess(res, 200, webhook, 'Webhook updated successfully');
});

export const deleteWebhook = asyncHandler(async (req, res, next) => {
  const webhook = await Webhook.findById(req.params.id);

  if (!webhook) {
    return next(new AppError('Webhook not found', 404));
  }

  if (webhook.owner.toString() !== req.user.id) {
    return next(new AppError('Not authorized', 403));
  }

  await webhook.deleteOne();

  sendSuccess(res, 200, null, 'Webhook deleted successfully');
});
