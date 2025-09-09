// dashboard/pages/api/guilds/index.ts
// API route pour récupérer les serveurs Discord de l'utilisateur

import { getServerSession } from "next-auth/next";
import type { NextApiRequest, NextApiResponse } from "next";
import { authOptions } from "../auth/[...nextauth]";

// Interface pour les informations d'une guild Discord
interface GuildInfo {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  permissions: string;
  features: string[];
  permissions_new: string;
}

// Interface pour la réponse de l'API
interface GuildResponse {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  permissions: string;
  canManage: boolean;
  iconUrl: string | null;
}

// Fonction pour générer l'URL de l'icône d'une guild
function getGuildIconUrl(guildId: string, iconHash: string | null): string | null {
  if (!iconHash) {
    return null;
  }
  
  const extension = iconHash.startsWith('a_') ? 'gif' : 'png';
  return `https://cdn.discordapp.com/icons/${guildId}/${iconHash}.${extension}?size=256`;
}

// Fonction pour vérifier si l'utilisateur peut gérer une guild
function canManageGuild(guild: GuildInfo): boolean {
  // L'utilisateur peut gérer si :
  // 1. Il est propriétaire du serveur
  // 2. Il a la permission "Gérer le serveur" (0x20)
  // 3. Il a la permission "Administrateur" (0x8)
  
  if (guild.owner) {
    return true;
  }
  
  const permissions = parseInt(guild.permissions);
  
  // Vérifier les permissions "Gérer le serveur" ou "Administrateur"
  const hasManageGuild = (permissions & 0x20) === 0x20;
  const hasAdministrator = (permissions & 0x8) === 0x8;
  
  return hasManageGuild || hasAdministrator;
}

// Fonction pour récupérer les guilds de l'utilisateur depuis l'API Discord
async function fetchUserGuilds(accessToken: string): Promise<GuildInfo[]> {
  try {
    const response = await fetch('https://discord.com/api/users/@me/guilds', {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Erreur API Discord:', response.status, errorText);
      throw new Error(`Erreur API Discord: ${response.status}`);
    }
    
    const guilds: GuildInfo[] = await response.json();
    return guilds;
    
  } catch (error) {
    console.error('Erreur lors de la récupération des guilds:', error);
    throw new Error('Impossible de récupérer les serveurs Discord');
  }
}

// Fonction pour vérifier si le bot est présent sur une guild
async function checkBotPresence(guildIds: string[]): Promise<Set<string>> {
  // Cette fonction devrait idéalement vérifier via l'API Discord Bot
  // ou via une base de données partagée avec le bot
  // Pour l'instant, on retourne un Set vide (le bot n'est sur aucun serveur)
  
  try {
    // TODO: Implémenter la vérification réelle de la présence du bot
    // Cela pourrait être fait via :
    // 1. Une API interne du bot
    // 2. Une base de données partagée
    // 3. L'API Discord Bot (si on a le token bot)
    
    return new Set<string>();
    
  } catch (error) {
    console.error('Erreur lors de la vérification de la présence du bot:', error);
    return new Set<string>();
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Seule la méthode GET est supportée
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ 
      error: 'Méthode non autorisée',
      message: `La méthode ${req.method} n'est pas supportée pour cette route`
    });
  }
  
  try {
    // Vérifier la session utilisateur
    const session = await getServerSession(req, res, authOptions);
    
    if (!session || !session.accessToken) {
      return res.status(401).json({ 
        error: 'Non authentifié',
        message: 'Vous devez être connecté pour accéder à cette ressource'
      });
    }
    
    // Récupérer les guilds de l'utilisateur
    const guilds = await fetchUserGuilds(session.accessToken);
    
    // Filtrer les guilds que l'utilisateur peut gérer
    const manageableGuilds = guilds.filter(canManageGuild);
    
    // Récupérer les IDs des guilds gérables
    const guildIds = manageableGuilds.map(guild => guild.id);
    
    // Vérifier la présence du bot sur ces guilds
    const botPresentGuilds = await checkBotPresence(guildIds);
    
    // Formater la réponse
    const response: GuildResponse[] = manageableGuilds.map(guild => ({
      id: guild.id,
      name: guild.name,
      icon: guild.icon,
      owner: guild.owner,
      permissions: guild.permissions,
      canManage: true, // Déjà filtré
      iconUrl: getGuildIconUrl(guild.id, guild.icon),
      botPresent: botPresentGuilds.has(guild.id)
    }));
    
    // Trier par nom pour une meilleure UX
    response.sort((a, b) => a.name.localeCompare(b.name));
    
    console.log(`✅ Récupération de ${response.length} serveurs pour l'utilisateur ${session.user?.name}`);
    
    return res.status(200).json({
      guilds: response,
      total: response.length,
      user: {
        id: session.user?.id,
        name: session.user?.name,
        avatar: session.user?.image
      }
    });
    
  } catch (error) {
    console.error('Erreur dans l\'API guilds:', error);
    
    // Gestion des erreurs spécifiques
    if (error instanceof Error) {
      if (error.message.includes('Erreur API Discord')) {
        return res.status(502).json({ 
          error: 'Erreur Discord',
          message: 'Impossible de récupérer les données depuis Discord'
        });
      }
      
      if (error.message.includes('Impossible de récupérer')) {
        return res.status(503).json({ 
          error: 'Service indisponible',
          message: 'Le service Discord est temporairement indisponible'
        });
      }
    }
    
    return res.status(500).json({ 
      error: 'Erreur serveur',
      message: 'Une erreur inattendue s\'est produite lors de la récupération des serveurs'
    });
  }
}