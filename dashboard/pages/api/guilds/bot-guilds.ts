// dashboard/pages/api/guilds/bot-guilds.ts
// API pour récupérer uniquement les serveurs où le bot est présent

import { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]';
import connectDB from '../../../lib/mongodb';
import GuildConfig from '../../../models/GuildConfig';

interface DiscordGuild {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  permissions: string;
  features: string[];
  approximate_member_count?: number;
}

interface BotGuild extends DiscordGuild {
  botPresent: boolean;
  memberCount?: number;
  configExists: boolean;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  try {
    // Vérifier l'authentification
    const session = await getServerSession(req, res, authOptions);
    if (!session?.accessToken) {
      return res.status(401).json({ error: 'Non authentifié' });
    }

    // Récupérer les guilds Discord de l'utilisateur
    const discordResponse = await fetch('https://discord.com/api/users/@me/guilds', {
      headers: {
        'Authorization': `Bearer ${session.accessToken}`,
      },
    });

    if (!discordResponse.ok) {
      throw new Error('Erreur lors de la récupération des serveurs Discord');
    }

    const userGuilds: DiscordGuild[] = await discordResponse.json();

    // Filtrer les guilds où l'utilisateur a les permissions de gestion
    const manageableGuilds = userGuilds.filter((guild: DiscordGuild) => {
      const permissions = parseInt(guild.permissions);
      // Vérifier si l'utilisateur a la permission MANAGE_GUILD (0x20) ou ADMINISTRATOR (0x8)
      return guild.owner || (permissions & 0x20) === 0x20 || (permissions & 0x8) === 0x8;
    });

    // Connecter à la base de données
    await connectDB();

    // Récupérer les configurations des guilds depuis la base de données
    const guildConfigs = await GuildConfig.find({
      guildId: { $in: manageableGuilds.map(g => g.id) }
    }).lean();

    // Créer un Set des IDs des guilds où le bot est présent
    const botGuildIds = new Set(guildConfigs.map(config => config.guildId));

    // Filtrer pour ne garder que les guilds où le bot est présent
    const botGuilds: BotGuild[] = manageableGuilds
      .filter(guild => botGuildIds.has(guild.id))
      .map(guild => {
        const config = guildConfigs.find(c => c.guildId === guild.id);
        return {
          ...guild,
          botPresent: true,
          configExists: !!config,
          memberCount: guild.approximate_member_count
        };
      });

    // Trier par nom par défaut
    botGuilds.sort((a, b) => a.name.localeCompare(b.name));

    res.status(200).json({
      guilds: botGuilds,
      total: botGuilds.length,
      message: botGuilds.length === 0 
        ? 'Aucun serveur trouvé où le bot est présent et vous avez les permissions de gestion'
        : `${botGuilds.length} serveur(s) trouvé(s)`
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des guilds du bot:', error);
    res.status(500).json({ 
      error: 'Erreur interne du serveur',
      details: error instanceof Error ? error.message : 'Erreur inconnue'
    });
  }
}