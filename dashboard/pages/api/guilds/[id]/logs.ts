import type { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]';

interface LogEntry {
  id: string;
  type: 'message' | 'voice' | 'member' | 'channel' | 'role' | 'moderation' | 'bot';
  action: string;
  userId?: string;
  username?: string;
  channelId?: string;
  channelName?: string;
  details: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

interface LogStats {
  totalEvents: number;
  eventsToday: number;
  messageStats: {
    totalMessages: number;
    messagesPerDay: { date: string; count: number }[];
    topChannels: { channelId: string; channelName: string; count: number }[];
    topUsers: { userId: string; username: string; count: number }[];
  };
  voiceStats: {
    totalMinutes: number;
    averageSessionLength: number;
    voicePerDay: { date: string; minutes: number }[];
    topVoiceUsers: { userId: string; username: string; minutes: number }[];
  };
  memberStats: {
    joins: number;
    leaves: number;
    joinLeavePerDay: { date: string; joins: number; leaves: number }[];
  };
  recentLogs: LogEntry[];
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<LogStats | { error: string }>
) {
  const session = await getServerSession(req, res, authOptions);
  
  if (!session) {
    return res.status(401).json({ error: 'Non autorisé' });
  }

  const { 
    id: guildId, 
    type = 'all', 
    limit = '50', 
    offset = '0',
    startDate,
    endDate
  } = req.query;
  
  if (!guildId || typeof guildId !== 'string') {
    return res.status(400).json({ error: 'ID de serveur invalide' });
  }

  try {
    if (req.method === 'GET') {
      const logData = await getLogData(
        guildId,
        type as string,
        parseInt(limit as string),
        parseInt(offset as string),
        startDate as string,
        endDate as string
      );
      return res.status(200).json(logData);
    } else {
      res.setHeader('Allow', ['GET']);
      return res.status(405).json({ error: 'Méthode non autorisée' });
    }
  } catch (error) {
    console.error('Erreur API logs:', error);
    return res.status(500).json({ error: 'Erreur interne du serveur' });
  }
}

function generateDateRange(days: number): string[] {
  const dates = [];
  const now = new Date();
  
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    dates.push(date.toISOString().split('T')[0]);
  }
  
  return dates;
}

async function getLogData(
  guildId: string,
  type: string = 'all',
  limit: number = 50,
  offset: number = 0,
  startDate?: string,
  endDate?: string
): Promise<LogStats> {
  // Simulation de données de logs
  // Dans un vrai projet, ceci ferait appel à une base de données
  
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  // Génération de logs récents simulés
  const recentLogs: LogEntry[] = [
    {
      id: '1',
      type: 'message',
      action: 'message_sent',
      userId: '123456789',
      username: 'ActiveUser',
      channelId: 'general',
      channelName: 'général',
      details: 'Message envoyé dans #général',
      timestamp: new Date(now.getTime() - 5 * 60 * 1000),
      metadata: { messageLength: 45, hasAttachment: false }
    },
    {
      id: '2',
      type: 'voice',
      action: 'voice_join',
      userId: '234567890',
      username: 'VoiceUser',
      channelId: 'voice1',
      channelName: 'Salon Vocal 1',
      details: 'Rejoint le salon vocal',
      timestamp: new Date(now.getTime() - 15 * 60 * 1000),
      metadata: { sessionStart: true }
    },
    {
      id: '3',
      type: 'member',
      action: 'member_join',
      userId: '345678901',
      username: 'NewMember',
      details: 'Nouveau membre rejoint le serveur',
      timestamp: new Date(now.getTime() - 30 * 60 * 1000),
      metadata: { accountAge: 30, verified: true }
    },
    {
      id: '4',
      type: 'moderation',
      action: 'member_muted',
      userId: '456789012',
      username: 'MutedUser',
      details: 'Membre mis en sourdine pour 1 heure',
      timestamp: new Date(now.getTime() - 45 * 60 * 1000),
      metadata: { duration: 60, reason: 'Spam' }
    },
    {
      id: '5',
      type: 'channel',
      action: 'channel_created',
      channelId: 'new-channel',
      channelName: 'nouveau-salon',
      details: 'Nouveau salon créé',
      timestamp: new Date(now.getTime() - 60 * 60 * 1000),
      metadata: { channelType: 'text', category: 'General' }
    }
  ];

  // Génération de données statistiques simulées
  const dates = generateDateRange(7);
  
  // Statistiques de messages
  const messagesPerDay = dates.map(date => ({
    date,
    count: Math.floor(Math.random() * 500) + 100
  }));
  
  const topChannels = [
    { channelId: 'general', channelName: 'général', count: 1250 },
    { channelId: 'random', channelName: 'random', count: 890 },
    { channelId: 'gaming', channelName: 'gaming', count: 650 },
    { channelId: 'music', channelName: 'musique', count: 420 },
    { channelId: 'memes', channelName: 'memes', count: 380 }
  ];
  
  const topUsers = [
    { userId: '123456789', username: 'SuperActiveUser', count: 450 },
    { userId: '234567890', username: 'ChatMaster', count: 380 },
    { userId: '345678901', username: 'RegularMember', count: 290 },
    { userId: '456789012', username: 'EventOrganizer', count: 220 },
    { userId: '567890123', username: 'HelpfulMember', count: 180 }
  ];
  
  // Statistiques vocales
  const voicePerDay = dates.map(date => ({
    date,
    minutes: Math.floor(Math.random() * 2000) + 500
  }));
  
  const topVoiceUsers = [
    { userId: '123456789', username: 'VoiceKing', minutes: 1200 },
    { userId: '234567890', username: 'MusicLover', minutes: 980 },
    { userId: '345678901', username: 'GameNight', minutes: 750 },
    { userId: '456789012', username: 'StudyBuddy', minutes: 620 },
    { userId: '567890123', username: 'ChillVibes', minutes: 480 }
  ];
  
  // Statistiques de membres
  const joinLeavePerDay = dates.map(date => ({
    date,
    joins: Math.floor(Math.random() * 10) + 1,
    leaves: Math.floor(Math.random() * 5) + 0
  }));
  
  // Calculs des totaux
  const totalMessages = messagesPerDay.reduce((sum, day) => sum + day.count, 0);
  const totalVoiceMinutes = voicePerDay.reduce((sum, day) => sum + day.minutes, 0);
  const totalJoins = joinLeavePerDay.reduce((sum, day) => sum + day.joins, 0);
  const totalLeaves = joinLeavePerDay.reduce((sum, day) => sum + day.leaves, 0);
  
  const eventsToday = recentLogs.filter(log => 
    log.timestamp >= today
  ).length;
  
  return {
    totalEvents: recentLogs.length + 2500, // Simulation d'un historique plus large
    eventsToday,
    messageStats: {
      totalMessages,
      messagesPerDay,
      topChannels,
      topUsers
    },
    voiceStats: {
      totalMinutes: totalVoiceMinutes,
      averageSessionLength: Math.round(totalVoiceMinutes / (topVoiceUsers.length * 10)),
      voicePerDay,
      topVoiceUsers
    },
    memberStats: {
      joins: totalJoins,
      leaves: totalLeaves,
      joinLeavePerDay
    },
    recentLogs: recentLogs.slice(offset, offset + limit)
  };
}