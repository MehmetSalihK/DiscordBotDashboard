// models/GuildConfig.js
// Modèle Mongoose pour la configuration des serveurs Discord

const { Schema, model } = require('mongoose');

const GuildSchema = new Schema({
  guildId: { 
    type: String, 
    required: true, 
    unique: true 
  },
  prefix: { 
    type: String, 
    default: '!' 
  },
  // Champs additionnels pour la configuration du serveur
  adminRoles: [{
    type: String // IDs des rôles administrateurs
  }],
  bannedUsers: [{
    type: String // IDs des utilisateurs bannis du bot
  }],
  enabledCommands: [{
    type: String // Noms des commandes activées
  }],
  welcomeChannel: {
    type: String, // ID du canal de bienvenue
    default: null
  },
  logChannel: {
    type: String, // ID du canal de logs
    default: null
  },
  autoRole: {
    type: String, // ID du rôle automatique
    default: null
  }
}, { 
  timestamps: true // Ajoute createdAt et updatedAt automatiquement
});

module.exports = model('GuildConfig', GuildSchema);