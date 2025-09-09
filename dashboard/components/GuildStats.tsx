// components/GuildStats.tsx
// Composant pour afficher les statistiques générales d'un serveur Discord

import React from 'react';
import { Users, Bot, MessageSquare, Mic, Shield, User } from 'lucide-react';

// Interface pour les statistiques du serveur
interface GuildStats {
  guildId: string;
  totalMembers: number;
  humans: number;
  bots: number;
  textChannels: number;
  voiceChannels: number;
  roles: number;
}

// Interface pour les props du composant
interface GuildStatsProps {
  stats: GuildStats;
  loading?: boolean;
}

// Interface pour une carte de statistique
interface StatCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
}

/**
 * Composant pour une carte de statistique individuelle
 */
const StatCard: React.FC<StatCardProps> = ({ title, value, icon, color, bgColor }) => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-shadow duration-200">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
            {title}
          </p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">
            {value.toLocaleString('fr-FR')}
          </p>
        </div>
        <div className={`p-3 rounded-full ${bgColor}`}>
          <div className={`w-6 h-6 ${color}`}>
            {icon}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Composant de chargement pour les statistiques
 */
const StatsLoadingSkeleton: React.FC = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[...Array(6)].map((_, index) => (
        <div key={index} className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-2 w-24 animate-pulse"></div>
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-16 animate-pulse"></div>
            </div>
            <div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse"></div>
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Composant principal pour afficher les statistiques du serveur
 */
const GuildStats: React.FC<GuildStatsProps> = ({ stats, loading = false }) => {
  if (loading) {
    return (
      <div className="mb-8">
        <div className="flex items-center mb-6">
          <div className="w-6 h-6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mr-3"></div>
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-48 animate-pulse"></div>
        </div>
        <StatsLoadingSkeleton />
      </div>
    );
  }

  // Configuration des cartes de statistiques
  const statCards = [
    {
      title: 'Membres totaux',
      value: stats.totalMembers,
      icon: <Users className="w-full h-full" />,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100 dark:bg-blue-900/20'
    },
    {
      title: 'Humains',
      value: stats.humans,
      icon: <User className="w-full h-full" />,
      color: 'text-green-600',
      bgColor: 'bg-green-100 dark:bg-green-900/20'
    },
    {
      title: 'Bots',
      value: stats.bots,
      icon: <Bot className="w-full h-full" />,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100 dark:bg-purple-900/20'
    },
    {
      title: 'Salons texte',
      value: stats.textChannels,
      icon: <MessageSquare className="w-full h-full" />,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100 dark:bg-orange-900/20'
    },
    {
      title: 'Salons vocaux',
      value: stats.voiceChannels,
      icon: <Mic className="w-full h-full" />,
      color: 'text-red-600',
      bgColor: 'bg-red-100 dark:bg-red-900/20'
    },
    {
      title: 'Rôles',
      value: stats.roles,
      icon: <Shield className="w-full h-full" />,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-100 dark:bg-indigo-900/20'
    }
  ];

  return (
    <div className="mb-8">
      {/* En-tête de la section */}
      <div className="flex items-center mb-6">
        <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg mr-3">
          <Users className="w-6 h-6 text-blue-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          📊 Statistiques du serveur
        </h2>
      </div>

      {/* Grille des cartes de statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((card, index) => (
          <StatCard
            key={index}
            title={card.title}
            value={card.value}
            icon={card.icon}
            color={card.color}
            bgColor={card.bgColor}
          />
        ))}
      </div>

      {/* Informations supplémentaires */}
      <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          <span className="font-medium">Note :</span> Les statistiques sont mises à jour en temps réel 
          et reflètent l'état actuel du serveur Discord.
        </p>
      </div>
    </div>
  );
};

export default GuildStats;
export type { GuildStats as GuildStatsType };