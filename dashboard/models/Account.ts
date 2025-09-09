// dashboard/models/Account.ts
// Modèle MongoDB pour les comptes OAuth NextAuth

import mongoose from 'mongoose';

const AccountSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true
  },
  type: {
    type: String,
    required: true
  },
  provider: {
    type: String,
    required: true
  },
  providerAccountId: {
    type: String,
    required: true
  },
  refresh_token: {
    type: String,
    required: false
  },
  access_token: {
    type: String,
    required: false
  },
  expires_at: {
    type: Number,
    required: false
  },
  token_type: {
    type: String,
    required: false
  },
  scope: {
    type: String,
    required: false
  },
  id_token: {
    type: String,
    required: false
  },
  session_state: {
    type: String,
    required: false
  }
}, {
  timestamps: true
});

// Index pour optimiser les requêtes
AccountSchema.index({ userId: 1 });
AccountSchema.index({ provider: 1, providerAccountId: 1 }, { unique: true });

export default mongoose.models.Account || mongoose.model('Account', AccountSchema);