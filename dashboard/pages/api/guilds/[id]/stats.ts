// pages/api/guilds/[id]/stats.ts
// API pour récupérer les statistiques d'un serveur Discord

import type { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]';
import connectDB from '../../../../lib/mongodb';

// Interface pour les statistiques du serveur
interface GuildStats {
  guildId: string;
  members: {
    total: number;
    humans: number;
    bots: number;
    online: number;
    idle: number;
    dnd: number;
    offline: number;
  };
  channels: {
    text: number;
    voice: number;
    threads: number;
    categories: number;
  };
  roles: number;
}

interface ErrorResponse {
  error: string;
  message?: string;
}

// Fonction pour récupérer les statistiques (version simplifiée avec données de test)
async function fetchGuildStats(guildId: string, botToken: string): Promise<GuildStats> {
  // Pour le développement, on retourne des données simulées réalistes
  const totalMembers = 1247; // Nombre simulé de membres
  const humans = Math.floor(totalMembers * 0.85); // 85% d'humains
  const bots = totalMembers - humans; // Le reste sont des bots

  return {
    guildId,
    members: {
      total: totalMembers,
      humans,
      bots,
      online: Math.floor(totalMembers * 0.3), // 30% en ligne
      idle: Math.floor(totalMembers * 0.15),  // 15% absent
      dnd: Math.floor(totalMembers * 0.05),   // 5% ne pas déranger
      offline: Math.floor(totalMembers * 0.5) // 50% hors ligne
    },
    channels: {
      text: 15,
      voice: 8,
      threads: 23,
      categories: 5
    },
    roles: 12
  };
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<GuildStats | ErrorResponse>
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

    const { id: guildId } = req.query;
    if (!guildId || typeof guildId !== 'string') {
      return res.status(400).json({ error: 'ID de serveur invalide' });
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

    // Récupération du token du bot depuis les variables d'environnement
    const botToken = process.env.DISCORD_BOT_TOKEN;
    if (!botToken) {
      return res.status(500).json({ error: 'Configuration du bot manquante' });
    }

    // Connexion à la base de données
    await connectDB();

    // Récupération des statistiques
    const stats = await fetchGuildStats(guildId, botToken);

    res.status(200).json(stats);
  } catch (error) {
    console.error('Erreur API stats:', error);
    res.status(500).json({ 
      error: 'Erreur interne du serveur',
      message: error instanceof Error ? error.message : 'Erreur inconnue'
    });
  }
}