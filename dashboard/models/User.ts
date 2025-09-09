// dashboard/models/User.ts
// Modèle MongoDB pour les utilisateurs NextAuth

import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  discordId: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: false
  },
  image: {
    type: String,
    required: false
  },
  username: {
    type: String,
    required: true
  },
  discriminator: {
    type: String,
    required: false
  },
  avatar: {
    type: String,
    required: false
  },
  emailVerified: {
    type: Date,
    required: false
  }
}, {
  timestamps: true
});

// Index pour optimiser les requêtes
UserSchema.index({ discordId: 1 });
UserSchema.index({ email: 1 });

export default mongoose.models.User || mongoose.model('User', UserSchema);