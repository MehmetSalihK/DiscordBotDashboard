// models/UserXP.ts
// Modèle pour l'expérience et les statistiques des utilisateurs par serveur

import mongoose, { Schema, Document } from 'mongoose';

export interface IUserXP extends Document {
  guildId: string;
  userId: string;
  xp: number;
  level: number;
  messagesCount: number;
  timeInVocal: number; // en secondes
  lastMessageAt?: Date;
  lastVocalAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserXPSchema: Schema = new Schema({
  guildId: {
    type: String,
    required: true,
    index: true
  },
  userId: {
    type: String,
    required: true,
    index: true
  },
  xp: {
    type: Number,
    required: true,
    default: 0,
    min: 0
  },
  level: {
    type: Number,
    required: true,
    default: 1,
    min: 1
  },
  messagesCount: {
    type: Number,
    required: true,
    default: 0,
    min: 0
  },
  timeInVocal: {
    type: Number,
    required: true,
    default: 0,
    min: 0
  },
  lastMessageAt: {
    type: Date,
    default: null
  },
  lastVocalAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Index composé pour optimiser les requêtes par serveur
UserXPSchema.index({ guildId: 1, userId: 1 }, { unique: true });
UserXPSchema.index({ guildId: 1, xp: -1 }); // Pour le leaderboard
UserXPSchema.index({ guildId: 1, level: -1 }); // Pour le tri par niveau
UserXPSchema.index({ guildId: 1, messagesCount: -1 }); // Pour le tri par messages
UserXPSchema.index({ guildId: 1, timeInVocal: -1 }); // Pour le tri par temps vocal

export default mongoose.models.UserXP || mongoose.model<IUserXP>('UserXP', UserXPSchema);

// Types pour l'API
export interface UserXPResponse {
  guildId: string;
  userId: string;
  username?: string; // Ajouté depuis Discord API si disponible
  avatar?: string; // Ajouté depuis Discord API si disponible
  xp: number;
  level: number;
  messagesCount: number;
  timeInVocal: number;
  lastMessageAt?: string;
  lastVocalAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username?: string;
  avatar?: string;
  xp: number;
  level: number;
  messagesCount: number;
  timeInVocal: number;
}

export interface LeaderboardResponse {
  entries: LeaderboardEntry[];
  total: number;
  page: number;
  limit: number;
  hasNext: boolean;
  hasPrev: boolean;
}