// dashboard/pages/api/user/profile.ts
// API route pour récupérer le profil utilisateur avec XP et statistiques

import { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]';
import { connectDB } from '../../../lib/mongodb';
import mongoose from 'mongoose';

// Modèle UserXP
const UserXPSchema = new mongoose.Schema({
  guildId: { type: String, required: true },
  userId: { type: String, required: true },
  xp: { type: Number, default: 0 },
  level: { type: Number, default: 1 },
  messagesCount: { type: Number, default: 0 },
  timeInVocal: { type: Number, default: 0 }, // en minutes
  lastMessageTime: { type: Date, default: Date.now },
  lastVocalTime: { type: Date, default: Date.now }
}, {
  timestamps: true
});

UserXPSchema.index({ guildId: 1, userId: 1 }, { unique: true });
UserXPSchema.index({ guildId: 1, xp: -1 });
UserXPSchema.index({ userId: 1 });

const UserXP = mongoose.models.UserXP || mongoose.model('UserXP', UserXPSchema);

// Interface pour les données XP d'un serveur
interface GuildXPData {
  guildId: string;
  guildName: string;
  guildIcon: string | null;
  xp: number;
  level: number;
  messagesCount: number;
  timeInVocal: number;
  rank: number;
  totalUsers: number;
  nextLevelXP: number;
  currentLevelXP: number;
}

// Interface pour les statistiques globales
interface UserGlobalStats {
  totalXP: number;
  totalMessages: number;
  totalVocalTime: number;
  averageLevel: number;
  totalGuilds: number;
  bestRank: number;
  bestGuildName: string;
}

// Interface pour la réponse
interface ProfileResponse {
  globalStats: UserGlobalStats;
  guildsData: GuildXPData[];
}

// Fonction pour calculer le niveau basé sur l'XP
function calculateLevel(xp: number): number {
  // Formule : niveau = floor(sqrt(xp / 100))
  return Math.floor(Math.sqrt(xp / 100)) + 1;
}

// Fonction pour calculer l'XP requis pour un niveau
function getXPForLevel(level: number): number {
  // Formule inverse : xp = (level - 1)² * 100
  return Math.pow(level - 1, 2) * 100;
}

// Fonction pour récupérer les informations d'une guild via l'API Discord
async function getGuildInfo(guildId: string, accessToken: string): Promise<{ name: string; icon: string | null } | null> {
  try {
    const response = await fetch(`https://discord.com/api/v10/guilds/${guildId}`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      return null;
    }

    const guild = await response.json();
    return {
      name: guild.name,
      icon: guild.icon
    };
  } catch (error) {
    console.error('Erreur lors de la récupération des informations de la guild:', error);
    return null;
  }
}

// Fonction pour vérifier si l'utilisateur a des permissions sur une guild
async function hasGuildPermissions(guildId: string, accessToken: string): Promise<boolean> {
  try {
    // Récupérer les guilds de l'utilisateur
    const response = await fetch('https://discord.com/api/v10/users/@me/guilds', {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      return false;
    }

    const guilds = await response.json();
    const guild = guilds.find((g: any) => g.id === guildId);
    
    if (!guild) {
      return false;
    }

    // Vérifier les permissions (MANAGE_GUILD ou ADMINISTRATOR)
    const permissions = parseInt(guild.permissions);
    const MANAGE_GUILD = 0x00000020;
    const ADMINISTRATOR = 0x00000008;
    
    return (permissions & MANAGE_GUILD) === MANAGE_GUILD || (permissions & ADMINISTRATOR) === ADMINISTRATOR;
  } catch (error) {
    console.error('Erreur lors de la vérification des permissions:', error);
    return false;
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  try {
    // Vérifier la session
    const session = await getServerSession(req, res, authOptions);
    if (!session || !session.user?.id) {
      return res.status(401).json({ error: 'Non authentifié' });
    }

    const userId = session.user.id;
    const accessToken = session.accessToken;

    if (!accessToken) {
      return res.status(401).json({ error: 'Token d\'accès manquant' });
    }

    // Connexion à MongoDB
    await connectDB();

    // Récupérer toutes les données XP de l'utilisateur
    const userXPData = await UserXP.find({ userId }).lean();

    if (userXPData.length === 0) {
      return res.status(200).json({
        globalStats: {
          totalXP: 0,
          totalMessages: 0,
          totalVocalTime: 0,
          averageLevel: 0,
          totalGuilds: 0,
          bestRank: 0,
          bestGuildName: ''
        },
        guildsData: []
      });
    }

    // Récupérer les informations des guilds et calculer les rangs
    const guildsData: GuildXPData[] = [];
    let totalXP = 0;
    let totalMessages = 0;
    let totalVocalTime = 0;
    let totalLevels = 0;
    let bestRank = Infinity;
    let bestGuildName = '';

    for (const xpData of userXPData) {
      try {
        // Vérifier les permissions sur la guild
        const hasPermissions = await hasGuildPermissions(xpData.guildId, accessToken);
        if (!hasPermissions) {
          continue; // Ignorer les guilds où l'utilisateur n'a pas de permissions
        }

        // Récupérer les informations de la guild
        const guildInfo = await getGuildInfo(xpData.guildId, accessToken);
        if (!guildInfo) {
          continue; // Ignorer si on ne peut pas récupérer les infos
        }

        // Calculer le rang de l'utilisateur dans cette guild
        const totalUsersInGuild = await UserXP.countDocuments({ guildId: xpData.guildId });
        const usersWithMoreXP = await UserXP.countDocuments({
          guildId: xpData.guildId,
          xp: { $gt: xpData.xp }
        });
        const rank = usersWithMoreXP + 1;

        // Calculer les XP pour les niveaux
        const currentLevel = calculateLevel(xpData.xp);
        const currentLevelXP = getXPForLevel(currentLevel);
        const nextLevelXP = getXPForLevel(currentLevel + 1);

        guildsData.push({
          guildId: xpData.guildId,
          guildName: guildInfo.name,
          guildIcon: guildInfo.icon,
          xp: xpData.xp,
          level: currentLevel,
          messagesCount: xpData.messagesCount,
          timeInVocal: xpData.timeInVocal,
          rank,
          totalUsers: totalUsersInGuild,
          nextLevelXP,
          currentLevelXP
        });

        // Accumuler les statistiques globales
        totalXP += xpData.xp;
        totalMessages += xpData.messagesCount;
        totalVocalTime += xpData.timeInVocal;
        totalLevels += currentLevel;

        // Suivre le meilleur rang
        if (rank < bestRank) {
          bestRank = rank;
          bestGuildName = guildInfo.name;
        }
      } catch (error) {
        console.error(`Erreur lors du traitement de la guild ${xpData.guildId}:`, error);
        continue;
      }
    }

    // Trier les guilds par XP décroissant
    guildsData.sort((a, b) => b.xp - a.xp);

    // Calculer les statistiques globales
    const globalStats: UserGlobalStats = {
      totalXP,
      totalMessages,
      totalVocalTime,
      averageLevel: guildsData.length > 0 ? Math.round(totalLevels / guildsData.length) : 0,
      totalGuilds: guildsData.length,
      bestRank: bestRank === Infinity ? 0 : bestRank,
      bestGuildName
    };

    const response: ProfileResponse = {
      globalStats,
      guildsData
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Erreur lors de la récupération du profil:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
}