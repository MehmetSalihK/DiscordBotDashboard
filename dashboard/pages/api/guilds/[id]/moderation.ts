import type { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]';

interface ModerationAction {
  id: string;
  action: 'ban' | 'kick' | 'mute' | 'unmute' | 'warn';
  targetId: string;
  targetUsername: string;
  targetAvatar?: string;
  moderatorId: string;
  moderatorUsername: string;
  reason: string;
  timestamp: Date;
  duration?: number; // en minutes pour les mutes temporaires
  active: boolean;
}

interface ModerationStats {
  totalActions: number;
  actionsToday: number;
  activeMutes: number;
  totalBans: number;
  recentActions: ModerationAction[];
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ModerationStats | { error: string }>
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
      // Récupérer les données de modération
      const moderationData = await getModerationData(guildId);
      return res.status(200).json(moderationData);
    } else if (req.method === 'POST') {
      // Exécuter une action de modération
      const { action, targetId, reason, duration } = req.body;
      
      if (!action || !targetId) {
        return res.status(400).json({ error: 'Action et cible requises' });
      }

      const result = await executeModerationAction({
        guildId,
        action,
        targetId,
        moderatorId: session.user?.id || '',
        reason: reason || 'Aucune raison fournie',
        duration
      });

      if (result.success) {
        return res.status(200).json({ message: 'Action exécutée avec succès' });
      } else {
        return res.status(500).json({ error: result.error || 'Erreur lors de l\'exécution' });
      }
    } else {
      res.setHeader('Allow', ['GET', 'POST']);
      return res.status(405).json({ error: 'Méthode non autorisée' });
    }
  } catch (error) {
    console.error('Erreur API modération:', error);
    return res.status(500).json({ error: 'Erreur interne du serveur' });
  }
}

async function getModerationData(guildId: string): Promise<ModerationStats> {
  // Simulation de données de modération
  // Dans un vrai projet, ceci ferait appel à une base de données
  
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  // Actions récentes simulées
  const recentActions: ModerationAction[] = [
    {
      id: '1',
      action: 'ban',
      targetId: '123456789',
      targetUsername: 'SpammerUser',
      targetAvatar: 'https://cdn.discordapp.com/embed/avatars/0.png',
      moderatorId: '987654321',
      moderatorUsername: 'ModeratorBot',
      reason: 'Spam répété',
      timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000), // Il y a 2h
      active: true
    },
    {
      id: '2',
      action: 'mute',
      targetId: '234567890',
      targetUsername: 'ToxicUser',
      targetAvatar: 'https://cdn.discordapp.com/embed/avatars/1.png',
      moderatorId: '987654321',
      moderatorUsername: 'ModeratorBot',
      reason: 'Langage inapproprié',
      timestamp: new Date(now.getTime() - 4 * 60 * 60 * 1000), // Il y a 4h
      duration: 60, // 1 heure
      active: false
    },
    {
      id: '3',
      action: 'warn',
      targetId: '345678901',
      targetUsername: 'NewUser',
      targetAvatar: 'https://cdn.discordapp.com/embed/avatars/2.png',
      moderatorId: '876543210',
      moderatorUsername: 'AdminUser',
      reason: 'Première infraction - rappel des règles',
      timestamp: new Date(now.getTime() - 6 * 60 * 60 * 1000), // Il y a 6h
      active: true
    },
    {
      id: '4',
      action: 'kick',
      targetId: '456789012',
      targetUsername: 'TrollUser',
      targetAvatar: 'https://cdn.discordapp.com/embed/avatars/3.png',
      moderatorId: '987654321',
      moderatorUsername: 'ModeratorBot',
      reason: 'Perturbation répétée',
      timestamp: new Date(now.getTime() - 12 * 60 * 60 * 1000), // Il y a 12h
      active: true
    },
    {
      id: '5',
      action: 'unmute',
      targetId: '567890123',
      targetUsername: 'ReformedUser',
      targetAvatar: 'https://cdn.discordapp.com/embed/avatars/4.png',
      moderatorId: '876543210',
      moderatorUsername: 'AdminUser',
      reason: 'Fin de sanction - comportement amélioré',
      timestamp: new Date(now.getTime() - 18 * 60 * 60 * 1000), // Il y a 18h
      active: true
    }
  ];

  // Calcul des statistiques
  const totalActions = recentActions.length + 45; // Simulation d'un historique plus large
  const actionsToday = recentActions.filter(action => 
    action.timestamp >= today
  ).length;
  const activeMutes = recentActions.filter(action => 
    action.action === 'mute' && action.active
  ).length;
  const totalBans = recentActions.filter(action => 
    action.action === 'ban'
  ).length + 12; // Simulation de bans plus anciens

  return {
    totalActions,
    actionsToday,
    activeMutes,
    totalBans,
    recentActions: recentActions.slice(0, 10) // Limiter à 10 actions récentes
  };
}

async function executeModerationAction(params: {
  guildId: string;
  action: string;
  targetId: string;
  moderatorId: string;
  reason: string;
  duration?: number;
}): Promise<{ success: boolean; error?: string }> {
  // Simulation d'exécution d'action de modération
  // Dans un vrai projet, ceci ferait appel à l'API Discord et à une base de données
  
  try {
    // Validation des paramètres
    if (!['ban', 'kick', 'mute', 'unmute', 'warn'].includes(params.action)) {
      return { success: false, error: 'Action non supportée' };
    }

    // Simulation d'un délai d'exécution
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Simulation de succès (95% de chance)
    if (Math.random() > 0.05) {
      console.log(`Action de modération exécutée: ${params.action} sur ${params.targetId} par ${params.moderatorId}`);
      return { success: true };
    } else {
      return { success: false, error: 'Échec de l\'exécution de l\'action' };
    }
  } catch (error) {
    console.error('Erreur lors de l\'exécution de l\'action de modération:', error);
    return { success: false, error: 'Erreur interne' };
  }
}