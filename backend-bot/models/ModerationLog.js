const mongoose = require('mongoose');

/**
 * Schéma pour stocker les logs de modération
 * Chaque action de modération (kick, ban, mute, etc.) sera enregistrée
 */
const moderationLogSchema = new mongoose.Schema({
    // ID du serveur Discord
    guildId: {
        type: String,
        required: true,
        index: true
    },
    
    // Type d'action effectuée
    action: {
        type: String,
        required: true,
        enum: ['kick', 'ban', 'unban', 'mute', 'unmute', 'warn', 'timeout']
    },
    
    // ID de l'utilisateur ciblé par l'action
    targetUserId: {
        type: String,
        required: true
    },
    
    // Nom d'utilisateur de la cible (pour affichage)
    targetUsername: {
        type: String,
        required: true
    },
    
    // ID du modérateur qui a effectué l'action
    moderatorId: {
        type: String,
        required: true
    },
    
    // Nom d'utilisateur du modérateur (pour affichage)
    moderatorUsername: {
        type: String,
        required: true
    },
    
    // Raison de l'action (optionnelle)
    reason: {
        type: String,
        default: 'Aucune raison spécifiée'
    },
    
    // Durée pour les actions temporaires (mute, timeout)
    duration: {
        type: Number, // en millisecondes
        default: null
    },
    
    // Date et heure de l'action
    timestamp: {
        type: Date,
        default: Date.now,
        index: true
    },
    
    // Informations supplémentaires (optionnel)
    additionalInfo: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true // Ajoute automatiquement createdAt et updatedAt
});

// Index composé pour optimiser les requêtes par serveur et date
moderationLogSchema.index({ guildId: 1, timestamp: -1 });

// Index pour rechercher par utilisateur ciblé
moderationLogSchema.index({ guildId: 1, targetUserId: 1 });

// Index pour rechercher par modérateur
moderationLogSchema.index({ guildId: 1, moderatorId: 1 });

/**
 * Méthode statique pour créer un nouveau log de modération
 * @param {Object} logData - Données du log
 * @returns {Promise<ModerationLog>} - Le log créé
 */
moderationLogSchema.statics.createLog = async function(logData) {
    try {
        const log = new this(logData);
        await log.save();
        console.log(`[MODERATION LOG] ${logData.action} effectué par ${logData.moderatorUsername} sur ${logData.targetUsername} dans ${logData.guildId}`);
        return log;
    } catch (error) {
        console.error('[MODERATION LOG ERROR]', error);
        throw error;
    }
};

/**
 * Méthode statique pour récupérer les logs d'un serveur
 * @param {string} guildId - ID du serveur
 * @param {number} limit - Nombre de logs à récupérer (défaut: 50)
 * @param {number} skip - Nombre de logs à ignorer (pour pagination)
 * @returns {Promise<Array>} - Liste des logs
 */
moderationLogSchema.statics.getGuildLogs = async function(guildId, limit = 50, skip = 0) {
    try {
        return await this.find({ guildId })
            .sort({ timestamp: -1 })
            .limit(limit)
            .skip(skip)
            .lean();
    } catch (error) {
        console.error('[MODERATION LOG ERROR]', error);
        return [];
    }
};

/**
 * Méthode statique pour récupérer les logs d'un utilisateur spécifique
 * @param {string} guildId - ID du serveur
 * @param {string} userId - ID de l'utilisateur
 * @param {number} limit - Nombre de logs à récupérer
 * @returns {Promise<Array>} - Liste des logs
 */
moderationLogSchema.statics.getUserLogs = async function(guildId, userId, limit = 20) {
    try {
        return await this.find({ 
            guildId, 
            $or: [
                { targetUserId: userId },
                { moderatorId: userId }
            ]
        })
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();
    } catch (error) {
        console.error('[MODERATION LOG ERROR]', error);
        return [];
    }
};

/**
 * Méthode statique pour obtenir les statistiques de modération
 * @param {string} guildId - ID du serveur
 * @param {Date} startDate - Date de début (optionnel)
 * @param {Date} endDate - Date de fin (optionnel)
 * @returns {Promise<Object>} - Statistiques
 */
moderationLogSchema.statics.getStats = async function(guildId, startDate = null, endDate = null) {
    try {
        const query = { guildId };
        
        if (startDate || endDate) {
            query.timestamp = {};
            if (startDate) query.timestamp.$gte = startDate;
            if (endDate) query.timestamp.$lte = endDate;
        }
        
        const stats = await this.aggregate([
            { $match: query },
            {
                $group: {
                    _id: '$action',
                    count: { $sum: 1 }
                }
            }
        ]);
        
        // Convertir en objet plus lisible
        const result = {
            total: 0,
            kick: 0,
            ban: 0,
            unban: 0,
            mute: 0,
            unmute: 0,
            warn: 0,
            timeout: 0
        };
        
        stats.forEach(stat => {
            result[stat._id] = stat.count;
            result.total += stat.count;
        });
        
        return result;
    } catch (error) {
        console.error('[MODERATION STATS ERROR]', error);
        return { total: 0 };
    }
};

module.exports = mongoose.model('ModerationLog', moderationLogSchema);