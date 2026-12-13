// A "stay logged in" session. The browser holds the raw token in a secure cookie;
// we only store a SHA-256 hash of it, so a database leak doesn't leak working tokens.
// Logging out deletes the row, which ends the session on the server too.

import mongoose from 'mongoose';

const refreshTokenSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    tokenHash: { type: String, required: true, unique: true },
    // MongoDB automatically deletes the document once this date has passed (TTL index).
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true },
);

export const RefreshToken = mongoose.model('RefreshToken', refreshTokenSchema);
