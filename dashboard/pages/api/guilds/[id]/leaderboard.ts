// pages/api/guilds/[id]/leaderboard.ts
// API pour récupérer le leaderboard d'un serveur Discord

import type { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]';
import connectDB from '../../../../lib/mongodb';
import UserXP, { LeaderboardResponse } from '../../../../models/UserXP';

interface ErrorResponse {
  error: string;
  message?: string;
}

// Fonction pour récupérer les informations utilisateur depuis Discord
async function fetchUserInfo(userIds: string[], botToken: string) {
  const userMap = new Map();
  
  try {
    // Récupérer les infos par batch pour optimiser
    for (const userId of userIds) {
      try {
        const response = await fetch(`https://discord.com/api/v10/users/${userId}`, {
          headers: {
            'Authorization': `Bot ${botToken}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (response.ok) {
          const user = await response.json();
          userMap.set(userId, {
            username: user.username,
            avatar: user.avatar
          });
        }
      } catch (error) {
        console.warn(`Erreur lors de la récupération de l'utilisateur ${userId}:`, error);
      }
    }
  } catch (error) {
    console.error('Erreur lors de la récupération des infos utilisateurs:', error);
  }
  
  return userMap;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<LeaderboardResponse | ErrorResponse>
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  try {
    // Vérification de l'authentification
    const session = await getServerSession(req, res, authOptions);
    if (!session) {
      return res.status(401).json({ error: 'Non authentifié' });
    }

    const { id: guildId, skip = '0', limit = '25', sortBy = 'xp', order = 'desc' } = req.query;
    
    if (!guildId || typeof guildId !== 'string') {
      return res.status(400).json({ error: 'ID de serveur invalide' });
    }

    // Validation des paramètres
    const skipNum = parseInt(skip as string, 10);
    const limitNum = Math.min(parseInt(limit as string, 10), 100); // Limite max de 100
    
    if (isNaN(skipNum) || isNaN(limitNum) || skipNum < 0 || limitNum < 1) {
      return res.status(400).json({ error: 'Paramètres de pagination invalides' });
    }

    // Validation du tri
    const validSortFields = ['xp', 'level', 'messagesCount', 'timeInVocal'];
    const validOrders = ['asc', 'desc'];
    
    if (!validSortFields.includes(sortBy as string) || !validOrders.includes(order as string)) {
      return res.status(400).json({ error: 'Paramètres de tri invalides' });
    }

    // Vérification que l'utilisateur a accès au serveur
    const userGuildsResponse = await fetch('https://discord.com/api/users/@me/guilds', {
      headers: {
        'Authorization': `Bearer ${session.accessToken}`,
      },
    });

    if (!userGuildsResponse.ok) {
      return res.status(403).json({ error: 'Impossible de vérifier l\'accès au serveur' });
    }

    const userGuilds = await userGuildsResponse.json();
    const hasAccess = userGuilds.some((guild: any) => guild.id === guildId);

    if (!hasAccess) {
      return res.status(403).json({ error: 'Accès non autorisé à ce serveur' });
    }

    // Connexion à la base de données
    await connectDB();

    // Construction de l'objet de tri
    const sortObject: any = {};
    sortObject[sortBy as string] = order === 'desc' ? -1 : 1;

    // Récupération des données avec pagination
    const [users, total] = await Promise.all([
      UserXP.find({ guildId })
        .sort(sortObject)
        .skip(skipNum)
        .limit(limitNum)
        .lean(),
      UserXP.countDocuments({ guildId })
    ]);

    // Récupération des informations Discord des utilisateurs
    const botToken = process.env.DISCORD_BOT_TOKEN;
    let userInfoMap = new Map();
    
    if (botToken) {
      const userIds = users.map(user => user.userId);
      userInfoMap = await fetchUserInfo(userIds, botToken);
    }

    // Formatage des données pour le leaderboard
    const entries = users.map((user, index) => {
      const userInfo = userInfoMap.get(user.userId);
      return {
        rank: skipNum + index + 1,
        userId: user.userId,
        username: userInfo?.username,
        avatar: userInfo?.avatar,
        xp: user.xp,
        level: user.level,
        messagesCount: user.messagesCount,
        timeInVocal: user.timeInVocal
      };
    });

    // Calcul de la pagination
    const currentPage = Math.floor(skipNum / limitNum) + 1;
    const totalPages = Math.ceil(total / limitNum);
    const hasNext = currentPage < totalPages;
    const hasPrev = currentPage > 1;

    const response: LeaderboardResponse = {
      entries,
      total,
      page: currentPage,
      limit: limitNum,
      hasNext,
      hasPrev
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Erreur API leaderboard:', error);
    res.status(500).json({ 
      error: 'Erreur interne du serveur',
      message: error instanceof Error ? error.message : 'Erreur inconnue'
    });
  }
}