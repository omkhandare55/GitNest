import mongoose from 'mongoose';
import { WEBHOOK_EVENTS_LIST } from '../constants/webhookEventTypes.js';

const webhookSchema = new mongoose.Schema(
  {
    repository: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Repository',
      required: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    url: {
      type: String,
      required: [true, 'Webhook URL is required'],
      trim: true,
    },
    secret: {
      type: String,
      default: null,
    },
    events: {
      type: [String],
      enum: WEBHOOK_EVENTS_LIST,
      required: [true, 'At least one event must be selected'],
      validate: {
        validator: (v) => v.length > 0,
        message: 'At least one event must be selected',
      },
    },
    active: {
      type: Boolean,
      default: true,
    },
    lastTriggeredAt: {
      type: Date,
      default: null,
    },
    failureCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

webhookSchema.index({ repository: 1, active: 1 });
webhookSchema.index({ owner: 1 });

const Webhook = mongoose.model('Webhook', webhookSchema);
export default Webhook;
