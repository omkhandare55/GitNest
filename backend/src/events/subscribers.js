import eventEmitter from './eventEmitter.js';
import ACTIVITY_TYPES from '../constants/activityTypes.js';
import WEBHOOK_EVENTS from '../constants/webhookEventTypes.js';
import { logActivitySafely } from '../utils/logActivitySafely.js';
import dispatchWebhookEvent from '../services/webhookDispatcher.service.js';

// Subscribe to USER_FOLLOWED domain event
eventEmitter.on('USER_FOLLOWED', async ({ actorId, targetId, targetUsername }) => {
  await logActivitySafely({
    actor: actorId,
    type: ACTIVITY_TYPES.USER_FOLLOWED,
    targetUser: targetId,
    metadata: { targetUsername },
  });
});

// Subscribe to USER_UNFOLLOWED domain event
eventEmitter.on('USER_UNFOLLOWED', async ({ actorId, targetId, targetUsername }) => {
  await logActivitySafely({
    actor: actorId,
    type: ACTIVITY_TYPES.USER_UNFOLLOWED,
    targetUser: targetId,
    metadata: { targetUsername },
  });
});

// Subscribe to REPOSITORY_STARRED domain event
eventEmitter.on('REPOSITORY_STARRED', async ({ actorId, repoId, repoName, starCount }) => {
  await logActivitySafely({
    actor: actorId,
    type: ACTIVITY_TYPES.REPOSITORY_STARRED,
    repository: repoId,
    metadata: { repoName },
  });

  await dispatchWebhookEvent(
    WEBHOOK_EVENTS.REPOSITORY_STARRED,
    { actor: actorId, repository: { id: repoId, name: repoName, starCount }, timestamp: new Date().toISOString() },
    repoId,
  );
});

// Subscribe to REPOSITORY_UNSTARRED domain event
eventEmitter.on('REPOSITORY_UNSTARRED', async ({ actorId, repoId, repoName, starCount }) => {
  await logActivitySafely({
    actor: actorId,
    type: ACTIVITY_TYPES.REPOSITORY_UNSTARRED,
    repository: repoId,
    metadata: { repoName },
  });

  await dispatchWebhookEvent(
    WEBHOOK_EVENTS.REPOSITORY_UNSTARRED,
    { actor: actorId, repository: { id: repoId, name: repoName, starCount }, timestamp: new Date().toISOString() },
    repoId,
  );
});

// Subscribe to REPOSITORY_FORKED domain event
eventEmitter.on('REPOSITORY_FORKED', async ({ actorId, repoId, repoName, forkId, forkName }) => {
  await logActivitySafely({
    actor: actorId,
    type: ACTIVITY_TYPES.REPOSITORY_FORKED,
    repository: repoId,
    metadata: { repoName },
  });

  await dispatchWebhookEvent(
    WEBHOOK_EVENTS.REPOSITORY_FORKED,
    {
      actor: actorId,
      repository: { id: repoId, name: repoName },
      fork: { id: forkId, name: forkName },
      timestamp: new Date().toISOString(),
    },
    repoId,
  );
});

// Subscribe to PULL_REQUEST_MERGED domain event
eventEmitter.on('PULL_REQUEST_MERGED', async ({ actorId, repoId, prNumber, prTitle }) => {
  await logActivitySafely({
    actor: actorId,
    type: ACTIVITY_TYPES.PULL_REQUEST_MERGED,
    repository: repoId,
    metadata: { prNumber, prTitle },
  });

  await dispatchWebhookEvent(
    WEBHOOK_EVENTS.PULL_REQUEST_MERGED,
    {
      actor: actorId,
      repository: { id: repoId, name: '' },
      pullRequest: { number: prNumber, title: prTitle, mergedBy: actorId },
      timestamp: new Date().toISOString(),
    },
    repoId,
  );
});

export default eventEmitter;
