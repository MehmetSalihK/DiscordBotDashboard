// dashboard/pages/api/guilds/filtered-guilds.ts
// API pour récupérer les serveurs où l'utilisateur ET le bot sont présents

import { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]';

// Interface pour les guilds
interface Guild {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  permissions: string;
  features: string[];
  approximate_member_count?: number;
}

// Interface pour la réponse de l'API Discord
interface DiscordGuild {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  permissions: string;
  features: string[];
  approximate_member_count?: number;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Vérifier que c'est une requête GET
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  try {
    // Vérifier l'authentification de l'utilisateur
    const session = await getServerSession(req, res, authOptions);
    if (!session?.accessToken) {
      return res.status(401).json({ error: 'Non authentifié' });
    }

    // Récupérer le token du bot depuis les variables d'environnement
    const botToken = process.env.BOT_TOKEN;
    if (!botToken) {
      console.error('Token du bot Discord manquant');
      return res.status(500).json({ error: 'Configuration du bot manquante' });
    }

    // Récupérer les serveurs de l'utilisateur
    const userGuildsResponse = await fetch('https://discord.com/api/v10/users/@me/guilds', {
      headers: {
        'Authorization': `Bearer ${session.accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!userGuildsResponse.ok) {
      console.error('Erreur API Discord (utilisateur):', userGuildsResponse.status, userGuildsResponse.statusText);
      return res.status(500).json({ 
        error: 'Erreur lors de la récupération des serveurs utilisateur',
        details: `Status: ${userGuildsResponse.status}` 
      });
    }

    const userGuilds: DiscordGuild[] = await userGuildsResponse.json();

    // Récupérer les serveurs où le bot est présent
    const botGuildsResponse = await fetch('https://discord.com/api/v10/users/@me/guilds', {
      headers: {
        'Authorization': `Bot ${botToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!botGuildsResponse.ok) {
      console.error('Erreur API Discord (bot):', botGuildsResponse.status, botGuildsResponse.statusText);
      return res.status(500).json({ 
        error: 'Erreur lors de la récupération des serveurs du bot',
        details: `Status: ${botGuildsResponse.status}` 
      });
    }

    const botGuilds: DiscordGuild[] = await botGuildsResponse.json();

    // Créer un Set des IDs des serveurs où le bot est présent pour un filtrage rapide
    const botGuildIds = new Set(botGuilds.map(guild => guild.id));

    // Filtrer les serveurs de l'utilisateur pour ne garder que ceux où le bot est présent
    const filteredGuilds = userGuilds.filter(guild => botGuildIds.has(guild.id));

    // Transformer les données pour le frontend
    const transformedGuilds: Guild[] = filteredGuilds.map(guild => ({
      id: guild.id,
      name: guild.name,
      icon: guild.icon,
      owner: guild.owner,
      permissions: guild.permissions,
      features: guild.features,
      approximate_member_count: guild.approximate_member_count,
    }));

    // Trier par nom
    transformedGuilds.sort((a, b) => a.name.localeCompare(b.name));

    return res.status(200).json({
      guilds: transformedGuilds,
      total: transformedGuilds.length,
      userGuildsCount: userGuilds.length,
      botGuildsCount: botGuilds.length,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Erreur dans /api/guilds/filtered-guilds:', error);
    return res.status(500).json({ 
      error: 'Erreur interne du serveur',
      details: error instanceof Error ? error.message : 'Erreur inconnue'
    });
  }
}