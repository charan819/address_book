// A person who can log in. Each user only ever sees their own contacts and tags.

import mongoose from 'mongoose';
import { toJSONOptions } from './toJSON.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    // We never store the real password, only a bcrypt "hash" of it.
    // It is hidden from every JSON response (unlike the old /api/auth/user/:id route).
    passwordHash: { type: String, required: true },
  },
  { timestamps: true, toJSON: toJSONOptions(['passwordHash']) },
);

export const User = mongoose.model('User', userSchema);
