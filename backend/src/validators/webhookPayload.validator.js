import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import WEBHOOK_EVENTS from '../constants/webhookEventTypes.js';

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

const payloadSchemas = {
  [WEBHOOK_EVENTS.REPOSITORY_STARRED]: {
    type: 'object',
    required: ['actor', 'repository'],
    properties: {
      actor: { type: 'string' },
      repository: {
        type: 'object',
        required: ['id', 'name', 'owner'],
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          owner: { type: 'string' },
          starCount: { type: 'integer' },
        },
      },
      timestamp: { type: 'string', format: 'date-time' },
    },
  },
  [WEBHOOK_EVENTS.REPOSITORY_UNSTARRED]: {
    type: 'object',
    required: ['actor', 'repository'],
    properties: {
      actor: { type: 'string' },
      repository: {
        type: 'object',
        required: ['id', 'name', 'owner'],
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          owner: { type: 'string' },
          starCount: { type: 'integer' },
        },
      },
      timestamp: { type: 'string', format: 'date-time' },
    },
  },
  [WEBHOOK_EVENTS.REPOSITORY_FORKED]: {
    type: 'object',
    required: ['actor', 'repository', 'fork'],
    properties: {
      actor: { type: 'string' },
      repository: {
        type: 'object',
        required: ['id', 'name', 'owner'],
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          owner: { type: 'string' },
        },
      },
      fork: {
        type: 'object',
        required: ['id', 'name', 'owner'],
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          owner: { type: 'string' },
        },
      },
      timestamp: { type: 'string', format: 'date-time' },
    },
  },
  [WEBHOOK_EVENTS.REPOSITORY_CREATED]: {
    type: 'object',
    required: ['actor', 'repository'],
    properties: {
      actor: { type: 'string' },
      repository: {
        type: 'object',
        required: ['id', 'name', 'owner'],
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          owner: { type: 'string' },
          visibility: { type: 'string' },
        },
      },
      timestamp: { type: 'string', format: 'date-time' },
    },
  },
  [WEBHOOK_EVENTS.PULL_REQUEST_MERGED]: {
    type: 'object',
    required: ['actor', 'repository', 'pullRequest'],
    properties: {
      actor: { type: 'string' },
      repository: {
        type: 'object',
        required: ['id', 'name'],
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
        },
      },
      pullRequest: {
        type: 'object',
        required: ['number', 'title'],
        properties: {
          number: { type: 'integer' },
          title: { type: 'string' },
          mergedBy: { type: 'string' },
        },
      },
      timestamp: { type: 'string', format: 'date-time' },
    },
  },
  default: {
    type: 'object',
    properties: {
      actor: { type: 'string' },
      repository: { type: 'object' },
      timestamp: { type: 'string', format: 'date-time' },
    },
  },
};

const validatorCache = new Map();

function getValidator(eventType) {
  if (validatorCache.has(eventType)) {
    return validatorCache.get(eventType);
  }
  const schema = payloadSchemas[eventType] || payloadSchemas.default;
  const validate = ajv.compile(schema);
  validatorCache.set(eventType, validate);
  return validate;
}

export function validateWebhookPayload(eventType, payload) {
  const validate = getValidator(eventType);
  const valid = validate(payload);
  if (!valid) {
    return {
      valid: false,
      errors: validate.errors.map((e) => ({
        path: e.instancePath || '/',
        message: e.message || 'Invalid value',
      })),
    };
  }
  return { valid: true, errors: null };
}

export default validateWebhookPayload;
