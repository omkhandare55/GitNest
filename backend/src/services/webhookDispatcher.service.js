import Webhook from '../models/Webhook.model.js';
import { validateWebhookPayload } from '../validators/webhookPayload.validator.js';
import { devLog } from '../utils/devLogger.js';

async function deliverWebhook(webhook, eventType, payload) {
  const validation = validateWebhookPayload(eventType, payload);
  if (!validation.valid) {
    devLog(`[webhook] Payload validation failed for ${webhook.url} (event: ${eventType}):`, validation.errors);
    return;
  }

  try {
    const body = JSON.stringify({
      event: eventType,
      payload,
      deliveredAt: new Date().toISOString(),
    });

    const headers = {
      'Content-Type': 'application/json',
      'User-Agent': 'GitNest-Webhook/1.0',
      'X-GitNest-Event': eventType,
      'X-GitNest-Delivery': crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    };

    if (webhook.secret) {
      const encoder = new TextEncoder();
      const key = await crypto.subtle.importKey(
        'raw',
        encoder.encode(webhook.secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign'],
      );
      const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(body));
      const hex = Array.from(new Uint8Array(signature))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      headers['X-Hub-Signature-256'] = `sha256=${hex}`;
    }

    const response = await fetch(webhook.url, {
      method: 'POST',
      headers,
      body,
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`Webhook responded with ${response.status}`);
    }

    webhook.lastTriggeredAt = new Date();
    webhook.failureCount = 0;
    await webhook.save();

    devLog(`[webhook] Delivered ${eventType} to ${webhook.url} (${response.status})`);
  } catch (error) {
    webhook.failureCount = (webhook.failureCount || 0) + 1;
    if (webhook.failureCount >= 10) {
      webhook.active = false;
      devLog(`[webhook] Deactivated ${webhook.url} after ${webhook.failureCount} failures`);
    }
    await webhook.save();
    devLog(`[webhook] Failed to deliver ${eventType} to ${webhook.url}: ${error.message}`);
  }
}

export async function dispatchWebhookEvent(eventType, payload, repositoryId) {
  try {
    const webhooks = await Webhook.find({
      repository: repositoryId,
      active: true,
      events: eventType,
    });

    if (webhooks.length === 0) {
      return;
    }

    const deliveries = webhooks.map((webhook) =>
      deliverWebhook(webhook, eventType, payload).catch((err) => {
        devLog(`[webhook] Unexpected error delivering to ${webhook.url}: ${err.message}`);
      }),
    );

    await Promise.allSettled(deliveries);
  } catch (error) {
    devLog(`[webhook] Dispatch error for ${eventType}: ${error.message}`);
  }
}

export default dispatchWebhookEvent;
