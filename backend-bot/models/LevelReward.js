// models/LevelReward.js
// Modèle pour stocker les récompenses de rôles automatiques basées sur les niveaux

const mongoose = require('mongoose');

const levelRewardSchema = new mongoose.Schema({
    guildId: {
        type: String,
        required: true,
        index: true
    },
    level: {
        type: Number,
        required: true,
        min: 1
    },
    roleId: {
        type: String,
        required: true
    },
    roleName: {
        type: String,
        required: true
    },
    description: {
        type: String,
        default: ''
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

// Index composé pour éviter les doublons niveau/serveur
levelRewardSchema.index({ guildId: 1, level: 1 }, { unique: true });

// Index pour optimiser les requêtes par serveur
levelRewardSchema.index({ guildId: 1, isActive: 1 });

// Méthode statique pour obtenir toutes les récompenses actives d'un serveur
levelRewardSchema.statics.getActiveRewards = async function(guildId) {
    return await this.find({ guildId, isActive: true })
        .sort({ level: 1 })
        .lean();
};

// Méthode statique pour obtenir les récompenses pour un niveau spécifique
levelRewardSchema.statics.getRewardsForLevel = async function(guildId, level) {
    return await this.find({ guildId, level, isActive: true })
        .lean();
};

// Méthode statique pour obtenir toutes les récompenses jusqu'à un niveau donné
levelRewardSchema.statics.getRewardsUpToLevel = async function(guildId, level) {
    return await this.find({ 
        guildId, 
        level: { $lte: level }, 
        isActive: true 
    })
        .sort({ level: 1 })
        .lean();
};

// Méthode statique pour ajouter ou mettre à jour une récompense
levelRewardSchema.statics.setReward = async function(guildId, level, roleId, roleName, description = '') {
    return await this.findOneAndUpdate(
        { guildId, level },
        { 
            guildId, 
            level, 
            roleId, 
            roleName, 
            description,
            isActive: true 
        },
        { upsert: true, new: true }
    );
};

// Méthode statique pour supprimer une récompense
levelRewardSchema.statics.removeReward = async function(guildId, level) {
    return await this.findOneAndDelete({ guildId, level });
};

// Méthode statique pour désactiver une récompense
levelRewardSchema.statics.disableReward = async function(guildId, level) {
    return await this.findOneAndUpdate(
        { guildId, level },
        { isActive: false },
        { new: true }
    );
};

// Méthode statique pour activer une récompense
levelRewardSchema.statics.enableReward = async function(guildId, level) {
    return await this.findOneAndUpdate(
        { guildId, level },
        { isActive: true },
        { new: true }
    );
};

module.exports = mongoose.model('LevelReward', levelRewardSchema);