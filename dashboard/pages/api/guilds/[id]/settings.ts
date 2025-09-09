import type { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]';

interface GuildSettings {
  guildId: string;
  prefix: string;
  language: string;
  timezone: string;
  features: {
    leveling: boolean;
    moderation: boolean;
    automod: boolean;
    welcomeMessages: boolean;
    musicBot: boolean;
    customCommands: boolean;
    logging: boolean;
    antiSpam: boolean;
  };
  moderation: {
    autoDeleteSpam: boolean;
    muteDuration: number; // en minutes
    maxWarnings: number;
    autoKickEnabled: boolean;
    autoBanEnabled: boolean;
    logChannel?: string;
  };
  leveling: {
    enabled: boolean;
    xpPerMessage: number;
    xpCooldown: number; // en secondes
    levelUpChannel?: string;
    levelUpMessage: string;
    noXpChannels: string[];
    noXpRoles: string[];
  };
  welcome: {
    enabled: boolean;
    channel?: string;
    message: string;
    embedColor: string;
    mentionUser: boolean;
  };
  logging: {
    enabled: boolean;
    channels: {
      moderation?: string;
      messages?: string;
      voice?: string;
      members?: string;
    };
  };
  automod: {
    enabled: boolean;
    filterProfanity: boolean;
    filterSpam: boolean;
    filterInvites: boolean;
    filterCaps: boolean;
    maxCapsPercentage: number;
    maxMentions: number;
  };
  customCommands: {
    enabled: boolean;
    commands: Array<{
      id: string;
      trigger: string;
      response: string;
      permissions: string[];
      cooldown: number;
    }>;
  };
  updatedAt: Date;
  updatedBy: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<GuildSettings | { error: string } | { success: boolean }>
) {
  const session = await getServerSession(req, res, authOptions);
  
  if (!session) {
    return res.status(401).json({ error: 'Non autorisé' });
  }

  const { id: guildId } = req.query;
  
  if (!guildId || typeof guildId !== 'string') {
    return res.status(400).json({ error: 'ID de serveur invalide' });
  }

  try {
    if (req.method === 'GET') {
      const settings = await getGuildSettings(guildId);
      return res.status(200).json(settings);
    } else if (req.method === 'POST' || req.method === 'PUT') {
      const updatedSettings = await updateGuildSettings(guildId, req.body, session.user?.email || 'unknown');
      return res.status(200).json(updatedSettings);
    } else if (req.method === 'PATCH') {
      // Mise à jour partielle
      const partialUpdate = await partialUpdateGuildSettings(guildId, req.body, session.user?.email || 'unknown');
      return res.status(200).json({ success: true });
    } else {
      res.setHeader('Allow', ['GET', 'POST', 'PUT', 'PATCH']);
      return res.status(405).json({ error: 'Méthode non autorisée' });
    }
  } catch (error) {
    console.error('Erreur API settings:', error);
    return res.status(500).json({ error: 'Erreur interne du serveur' });
  }
}

async function getGuildSettings(guildId: string): Promise<GuildSettings> {
  // Simulation de récupération des paramètres depuis la base de données
  // Dans un vrai projet, ceci ferait appel à une base de données
  
  const defaultSettings: GuildSettings = {
    guildId,
    prefix: '!',
    language: 'fr',
    timezone: 'Europe/Paris',
    features: {
      leveling: true,
      moderation: true,
      automod: true,
      welcomeMessages: true,
      musicBot: false,
      customCommands: true,
      logging: true,
      antiSpam: true
    },
    moderation: {
      autoDeleteSpam: true,
      muteDuration: 60, // 1 heure
      maxWarnings: 3,
      autoKickEnabled: false,
      autoBanEnabled: false,
      logChannel: undefined
    },
    leveling: {
      enabled: true,
      xpPerMessage: 15,
      xpCooldown: 60, // 1 minute
      levelUpChannel: undefined,
      levelUpMessage: 'Félicitations {user} ! Tu as atteint le niveau {level} ! 🎉',
      noXpChannels: [],
      noXpRoles: []
    },
    welcome: {
      enabled: true,
      channel: undefined,
      message: 'Bienvenue {user} sur le serveur ! 👋',
      embedColor: '#5865F2',
      mentionUser: true
    },
    logging: {
      enabled: true,
      channels: {
        moderation: undefined,
        messages: undefined,
        voice: undefined,
        members: undefined
      }
    },
    automod: {
      enabled: true,
      filterProfanity: true,
      filterSpam: true,
      filterInvites: true,
      filterCaps: true,
      maxCapsPercentage: 70,
      maxMentions: 5
    },
    customCommands: {
      enabled: true,
      commands: [
        {
          id: '1',
          trigger: 'règles',
          response: 'Voici les règles du serveur : https://example.com/rules',
          permissions: ['@everyone'],
          cooldown: 30
        },
        {
          id: '2',
          trigger: 'support',
          response: 'Pour obtenir de l\'aide, contactez les modérateurs.',
          permissions: ['@everyone'],
          cooldown: 60
        }
      ]
    },
    updatedAt: new Date(),
    updatedBy: 'system'
  };

  return defaultSettings;
}

async function updateGuildSettings(
  guildId: string, 
  newSettings: Partial<GuildSettings>,
  updatedBy: string
): Promise<GuildSettings> {
  // Simulation de mise à jour complète des paramètres
  // Dans un vrai projet, ceci mettrait à jour la base de données
  
  const currentSettings = await getGuildSettings(guildId);
  
  const updatedSettings: GuildSettings = {
    ...currentSettings,
    ...newSettings,
    guildId, // S'assurer que l'ID ne change pas
    updatedAt: new Date(),
    updatedBy
  };
  
  // Validation des données
  if (updatedSettings.prefix && updatedSettings.prefix.length > 5) {
    throw new Error('Le préfixe ne peut pas dépasser 5 caractères');
  }
  
  if (updatedSettings.leveling?.xpPerMessage && 
      (updatedSettings.leveling.xpPerMessage < 1 || updatedSettings.leveling.xpPerMessage > 100)) {
    throw new Error('L\'XP par message doit être entre 1 et 100');
  }
  
  if (updatedSettings.moderation?.muteDuration && 
      (updatedSettings.moderation.muteDuration < 1 || updatedSettings.moderation.muteDuration > 10080)) {
    throw new Error('La durée de mute doit être entre 1 minute et 7 jours');
  }
  
  console.log(`Paramètres mis à jour pour le serveur ${guildId} par ${updatedBy}`);
  
  return updatedSettings;
}

async function partialUpdateGuildSettings(
  guildId: string,
  partialSettings: any,
  updatedBy: string
): Promise<void> {
  // Simulation de mise à jour partielle
  // Dans un vrai projet, ceci mettrait à jour seulement les champs spécifiés
  
  console.log(`Mise à jour partielle pour le serveur ${guildId}:`, partialSettings);
  console.log(`Mis à jour par: ${updatedBy}`);
  
  // Ici on pourrait valider et appliquer seulement les changements spécifiés
  // Par exemple, si seulement le préfixe est fourni, on ne met à jour que le préfixe
}