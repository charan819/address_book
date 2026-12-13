// A label like "Family" or "Work" that a user can attach to contacts.

import mongoose from 'mongoose';
import { toJSONOptions } from './toJSON.js';

const tagSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 30 },
    color: { type: String, default: '#5c6bc0' },
  },
  { timestamps: true, toJSON: toJSONOptions() },
);

// The same user can't have two tags with the same name.
tagSchema.index({ owner: 1, name: 1 }, { unique: true });

export const Tag = mongoose.model('Tag', tagSchema);
