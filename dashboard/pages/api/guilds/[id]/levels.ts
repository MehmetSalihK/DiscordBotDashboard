import type { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]';

interface UserXP {
  userId: string;
  username: string;
  discriminator: string;
  avatar: string;
  xp: number;
  level: number;
  messagesCount: number;
  timeInVocal: number; // en minutes
  rank: number;
  xpToNextLevel: number;
  totalXpForNextLevel: number;
}

interface LevelStats {
  totalUsers: number;
  averageLevel: number;
  topLevel: number;
  totalMessages: number;
  totalVoiceTime: number;
  leaderboard: UserXP[];
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<LevelStats | { error: string }>
) {
  const session = await getServerSession(req, res, authOptions);
  
  if (!session) {
    return res.status(401).json({ error: 'Non autorisé' });
  }

  const { id: guildId, limit = '25', offset = '0', search = '' } = req.query;
  
  if (!guildId || typeof guildId !== 'string') {
    return res.status(400).json({ error: 'ID de serveur invalide' });
  }

  try {
    if (req.method === 'GET') {
      const levelData = await getLevelData(
        guildId, 
        parseInt(limit as string), 
        parseInt(offset as string),
        search as string
      );
      return res.status(200).json(levelData);
    } else {
      res.setHeader('Allow', ['GET']);
      return res.status(405).json({ error: 'Méthode non autorisée' });
    }
  } catch (error) {
    console.error('Erreur API niveaux:', error);
    return res.status(500).json({ error: 'Erreur interne du serveur' });
  }
}

function calculateLevel(xp: number): number {
  // Formule: level = floor(sqrt(xp / 100))
  return Math.floor(Math.sqrt(xp / 100));
}

function calculateXpForLevel(level: number): number {
  // XP requis pour atteindre un niveau: level^2 * 100
  return level * level * 100;
}

function calculateXpToNextLevel(currentXp: number, currentLevel: number): { xpToNext: number; totalForNext: number } {
  const nextLevel = currentLevel + 1;
  const totalForNext = calculateXpForLevel(nextLevel);
  const xpToNext = totalForNext - currentXp;
  return { xpToNext, totalForNext };
}

async function getLevelData(
  guildId: string, 
  limit: number = 25, 
  offset: number = 0,
  search: string = ''
): Promise<LevelStats> {
  // Simulation de données de niveaux
  // Dans un vrai projet, ceci ferait appel à une base de données
  
  // Génération de données simulées
  const simulatedUsers: Omit<UserXP, 'rank' | 'xpToNextLevel' | 'totalXpForNextLevel'>[] = [
    {
      userId: '123456789012345678',
      username: 'SuperActiveUser',
      discriminator: '0001',
      avatar: 'https://cdn.discordapp.com/embed/avatars/0.png',
      xp: 15000,
      level: 0,
      messagesCount: 2500,
      timeInVocal: 1200
    },
    {
      userId: '234567890123456789',
      username: 'ChatMaster',
      discriminator: '0002',
      avatar: 'https://cdn.discordapp.com/embed/avatars/1.png',
      xp: 12000,
      level: 0,
      messagesCount: 2100,
      timeInVocal: 800
    },
    {
      userId: '345678901234567890',
      username: 'VoiceKing',
      discriminator: '0003',
      avatar: 'https://cdn.discordapp.com/embed/avatars/2.png',
      xp: 10500,
      level: 0,
      messagesCount: 1200,
      timeInVocal: 2400
    },
    {
      userId: '456789012345678901',
      username: 'RegularMember',
      discriminator: '0004',
      avatar: 'https://cdn.discordapp.com/embed/avatars/3.png',
      xp: 8500,
      level: 0,
      messagesCount: 1800,
      timeInVocal: 600
    },
    {
      userId: '567890123456789012',
      username: 'NewcomerPro',
      discriminator: '0005',
      avatar: 'https://cdn.discordapp.com/embed/avatars/4.png',
      xp: 7200,
      level: 0,
      messagesCount: 1500,
      timeInVocal: 400
    },
    {
      userId: '678901234567890123',
      username: 'SilentWatcher',
      discriminator: '0006',
      avatar: 'https://cdn.discordapp.com/embed/avatars/5.png',
      xp: 6000,
      level: 0,
      messagesCount: 800,
      timeInVocal: 1800
    },
    {
      userId: '789012345678901234',
      username: 'EventOrganizer',
      discriminator: '0007',
      avatar: 'https://cdn.discordapp.com/embed/avatars/0.png',
      xp: 5500,
      level: 0,
      messagesCount: 1200,
      timeInVocal: 900
    },
    {
      userId: '890123456789012345',
      username: 'HelpfulMember',
      discriminator: '0008',
      avatar: 'https://cdn.discordapp.com/embed/avatars/1.png',
      xp: 4800,
      level: 0,
      messagesCount: 1000,
      timeInVocal: 600
    },
    {
      userId: '901234567890123456',
      username: 'CasualChatter',
      discriminator: '0009',
      avatar: 'https://cdn.discordapp.com/embed/avatars/2.png',
      xp: 4200,
      level: 0,
      messagesCount: 900,
      timeInVocal: 300
    },
    {
      userId: '012345678901234567',
      username: 'LurkerPlus',
      discriminator: '0010',
      avatar: 'https://cdn.discordapp.com/embed/avatars/3.png',
      xp: 3600,
      level: 0,
      messagesCount: 600,
      timeInVocal: 1200
    }
  ];

  // Générer plus d'utilisateurs pour la simulation
  for (let i = 11; i <= 50; i++) {
    simulatedUsers.push({
      userId: `${i.toString().padStart(18, '0')}`,
      username: `User${i}`,
      discriminator: i.toString().padStart(4, '0'),
      avatar: `https://cdn.discordapp.com/embed/avatars/${i % 6}.png`,
      xp: Math.floor(Math.random() * 3000) + 500,
      level: 0,
      messagesCount: Math.floor(Math.random() * 800) + 100,
      timeInVocal: Math.floor(Math.random() * 600) + 50
    });
  }

  // Calculer les niveaux et trier par XP
  const processedUsers = simulatedUsers
    .map(user => {
      const level = calculateLevel(user.xp);
      const { xpToNext, totalForNext } = calculateXpToNextLevel(user.xp, level);
      return {
        ...user,
        level,
        xpToNextLevel: xpToNext,
        totalXpForNextLevel: totalForNext,
        rank: 0 // Sera calculé après le tri
      };
    })
    .sort((a, b) => b.xp - a.xp)
    .map((user, index) => ({ ...user, rank: index + 1 }));

  // Filtrer par recherche si fournie
  const filteredUsers = search 
    ? processedUsers.filter(user => 
        user.username.toLowerCase().includes(search.toLowerCase())
      )
    : processedUsers;

  // Pagination
  const paginatedUsers = filteredUsers.slice(offset, offset + limit);

  // Calcul des statistiques
  const totalUsers = processedUsers.length;
  const averageLevel = processedUsers.reduce((sum, user) => sum + user.level, 0) / totalUsers;
  const topLevel = Math.max(...processedUsers.map(user => user.level));
  const totalMessages = processedUsers.reduce((sum, user) => sum + user.messagesCount, 0);
  const totalVoiceTime = processedUsers.reduce((sum, user) => sum + user.timeInVocal, 0);

  return {
    totalUsers,
    averageLevel: Math.round(averageLevel * 10) / 10,
    topLevel,
    totalMessages,
    totalVoiceTime,
    leaderboard: paginatedUsers
  };
}