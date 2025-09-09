// models/UserXP.js
// Modèle pour stocker l'XP, niveau et statistiques des utilisateurs par serveur

const mongoose = require('mongoose');

const userXPSchema = new mongoose.Schema({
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
        default: 0,
        min: 0
    },
    level: {
        type: Number,
        default: 0,
        min: 0
    },
    messagesCount: {
        type: Number,
        default: 0,
        min: 0
    },
    timeInVocal: {
        type: Number,
        default: 0,
        min: 0 // En minutes
    },
    lastMessageTime: {
        type: Date,
        default: null // Pour le cooldown anti-spam
    },
    voiceJoinTime: {
        type: Date,
        default: null // Pour calculer le temps en vocal
    }
}, {
    timestamps: true
});

// Index composé pour optimiser les requêtes par serveur et utilisateur
userXPSchema.index({ guildId: 1, userId: 1 }, { unique: true });

// Index pour les leaderboards (tri par XP décroissant)
userXPSchema.index({ guildId: 1, xp: -1 });

// Méthode statique pour calculer le niveau basé sur l'XP
userXPSchema.statics.calculateLevel = function(xp) {
    // Formule : niveau = floor(sqrt(xp / 100))
    // Niveau 1 = 100 XP, Niveau 2 = 400 XP, Niveau 3 = 900 XP, etc.
    return Math.floor(Math.sqrt(xp / 100));
};

// Méthode statique pour calculer l'XP requis pour un niveau donné
userXPSchema.statics.getXPForLevel = function(level) {
    return level * level * 100;
};

// Méthode statique pour calculer l'XP requis pour le prochain niveau
userXPSchema.statics.getXPForNextLevel = function(currentLevel) {
    return (currentLevel + 1) * (currentLevel + 1) * 100;
};

// Méthode d'instance pour ajouter de l'XP et mettre à jour le niveau
userXPSchema.methods.addXP = function(amount) {
    this.xp += amount;
    const newLevel = this.constructor.calculateLevel(this.xp);
    const leveledUp = newLevel > this.level;
    this.level = newLevel;
    return { leveledUp, newLevel, totalXP: this.xp };
};

// Méthode d'instance pour vérifier si l'utilisateur peut gagner de l'XP (cooldown)
userXPSchema.methods.canGainXP = function(cooldownMinutes = 1) {
    if (!this.lastMessageTime) return true;
    const now = new Date();
    const timeDiff = (now - this.lastMessageTime) / (1000 * 60); // en minutes
    return timeDiff >= cooldownMinutes;
};

// Méthode d'instance pour démarrer une session vocale
userXPSchema.methods.startVoiceSession = function() {
    this.voiceJoinTime = new Date();
};

// Méthode d'instance pour terminer une session vocale et calculer l'XP
userXPSchema.methods.endVoiceSession = function() {
    if (!this.voiceJoinTime) return 0;
    
    const now = new Date();
    const timeSpent = (now - this.voiceJoinTime) / (1000 * 60); // en minutes
    
    if (timeSpent >= 1) { // Minimum 1 minute pour gagner de l'XP
        this.timeInVocal += timeSpent;
        const xpGained = Math.floor(timeSpent); // 1 XP par minute
        const result = this.addXP(xpGained);
        this.voiceJoinTime = null;
        return { timeSpent, xpGained, ...result };
    }
    
    this.voiceJoinTime = null;
    return { timeSpent: 0, xpGained: 0 };
};

// Méthode statique pour obtenir le leaderboard d'un serveur
userXPSchema.statics.getLeaderboard = async function(guildId, limit = 10, skip = 0) {
    return await this.find({ guildId })
        .sort({ xp: -1 })
        .limit(limit)
        .skip(skip)
        .lean();
};

// Méthode statique pour obtenir les statistiques globales d'un serveur
userXPSchema.statics.getGuildStats = async function(guildId) {
    const stats = await this.aggregate([
        { $match: { guildId } },
        {
            $group: {
                _id: null,
                totalUsers: { $sum: 1 },
                totalMessages: { $sum: '$messagesCount' },
                totalVoiceTime: { $sum: '$timeInVocal' },
                totalXP: { $sum: '$xp' },
                averageLevel: { $avg: '$level' },
                maxLevel: { $max: '$level' }
            }
        }
    ]);
    
    return stats[0] || {
        totalUsers: 0,
        totalMessages: 0,
        totalVoiceTime: 0,
        totalXP: 0,
        averageLevel: 0,
        maxLevel: 0
    };
};

// Méthode statique pour obtenir ou créer un utilisateur
userXPSchema.statics.getOrCreateUser = async function(guildId, userId) {
    let user = await this.findOne({ guildId, userId });
    
    if (!user) {
        user = new this({ guildId, userId });
        await user.save();
    }
    
    return user;
};

module.exports = mongoose.model('UserXP', userXPSchema);