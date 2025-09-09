// dashboard/models/Session.ts
// Modèle MongoDB pour les sessions NextAuth

import mongoose from 'mongoose';

const SessionSchema = new mongoose.Schema({
  sessionToken: {
    type: String,
    required: true,
    unique: true
  },
  userId: {
    type: String,
    required: true
  },
  expires: {
    type: Date,
    required: true
  }
}, {
  timestamps: true
});

// Index pour optimiser les requêtes
SessionSchema.index({ sessionToken: 1 });
SessionSchema.index({ userId: 1 });
SessionSchema.index({ expires: 1 });

export default mongoose.models.Session || mongoose.model('Session', SessionSchema);