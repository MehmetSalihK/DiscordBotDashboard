// dashboard/pages/api/bot/guilds.ts
// API pour récupérer les serveurs où le bot est présent

import { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]';

// Interface pour les guilds du bot
interface BotGuild {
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
    if (!session) {
      return res.status(401).json({ error: 'Non authentifié' });
    }

    // Récupérer le token du bot depuis les variables d'environnement
    const botToken = process.env.BOT_TOKEN;
    if (!botToken) {
      console.error('Token du bot Discord manquant');
      return res.status(500).json({ error: 'Configuration du bot manquante' });
    }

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

    // Transformer les données pour le frontend
    const transformedGuilds: BotGuild[] = botGuilds.map(guild => ({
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
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Erreur dans /api/bot/guilds:', error);
    return res.status(500).json({ 
      error: 'Erreur interne du serveur',
      details: error instanceof Error ? error.message : 'Erreur inconnue'
    });
  }
}