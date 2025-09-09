// models/GuildConfig.ts
// Modèle pour la configuration des serveurs Discord

import mongoose, { Schema, Document } from 'mongoose';

export interface IGuildConfig extends Document {
  guildId: string;
  prefix: string;
  options: {
    enablePrefix: boolean;
    enableSlash: boolean;
    enableContext: boolean;
    enableGlobalInteractions: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const GuildConfigSchema: Schema = new Schema({
  guildId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  prefix: {
    type: String,
    required: true,
    default: '!'
  },
  options: {
    enablePrefix: {
      type: Boolean,
      default: true
    },
    enableSlash: {
      type: Boolean,
      default: true
    },
    enableContext: {
      type: Boolean,
      default: true
    },
    enableGlobalInteractions: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true
});

// Index pour optimiser les requêtes
GuildConfigSchema.index({ guildId: 1 });

export default mongoose.models.GuildConfig || mongoose.model<IGuildConfig>('GuildConfig', GuildConfigSchema);

// Types pour l'API
export interface GuildConfigResponse {
  guildId: string;
  prefix: string;
  options: {
    enablePrefix: boolean;
    enableSlash: boolean;
    enableContext: boolean;
    enableGlobalInteractions: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface UpdateGuildConfigRequest {
  prefix?: string;
  options?: {
    enablePrefix?: boolean;
    enableSlash?: boolean;
    enableContext?: boolean;
    enableGlobalInteractions?: boolean;
  };
}