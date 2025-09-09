// dashboard/pages/profile.tsx
// Page de profil utilisateur avec XP et niveaux

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Link from 'next/link';
import { GetServerSideProps } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from './api/auth/[...nextauth]';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

// Interface pour les données XP d'un serveur
interface GuildXPData {
  guildId: string;
  guildName: string;
  guildIcon: string | null;
  xp: number;
  level: number;
  messagesCount: number;
  timeInVocal: number;
  rank: number;
  totalUsers: number;
  nextLevelXP: number;
  currentLevelXP: number;
}

// Interface pour les statistiques globales de l'utilisateur
interface UserGlobalStats {
  totalXP: number;
  totalMessages: number;
  totalVocalTime: number;
  averageLevel: number;
  totalGuilds: number;
  bestRank: number;
  bestGuildName: string;
}

// Interface pour la réponse de l'API
interface ProfileResponse {
  globalStats: UserGlobalStats;
  guildsData: GuildXPData[];
}

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [profileData, setProfileData] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedGuild, setSelectedGuild] = useState<string | null>(null);

  // Charger les données du profil
  useEffect(() => {
    if (status === 'loading') return;
    if (!session) {
      router.push('/auth/signin');
      return;
    }

    loadProfileData();
  }, [session, status]);

  const loadProfileData = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/user/profile');
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erreur lors du chargement du profil');
      }

      const data = await response.json();
      setProfileData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const getGuildIconUrl = (guildId: string, icon: string | null): string => {
    if (icon) {
      return `https://cdn.discordapp.com/icons/${guildId}/${icon}.png?size=64`;
    }
    return '/default-server.png';
  };

  const calculateXPProgress = (currentXP: number, currentLevelXP: number, nextLevelXP: number): number => {
    const levelXP = currentXP - currentLevelXP;
    const levelRange = nextLevelXP - currentLevelXP;
    return Math.min(100, Math.max(0, (levelXP / levelRange) * 100));
  };

  const getRankColor = (rank: number, totalUsers: number): string => {
    const percentage = (rank / totalUsers) * 100;
    if (percentage <= 10) return 'text-yellow-600'; // Top 10%
    if (percentage <= 25) return 'text-blue-600';   // Top 25%
    if (percentage <= 50) return 'text-green-600';  // Top 50%
    return 'text-gray-600';
  };

  const getRankBadge = (rank: number, totalUsers: number): string => {
    const percentage = (rank / totalUsers) * 100;
    if (percentage <= 1) return '🏆'; // Top 1%
    if (percentage <= 5) return '🥇'; // Top 5%
    if (percentage <= 10) return '🥈'; // Top 10%
    if (percentage <= 25) return '🥉'; // Top 25%
    return '📊';
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement du profil...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 text-xl mb-4">❌ Erreur</div>
          <p className="text-gray-600 mb-4">{error}</p>
          <Link href="/" className="text-blue-600 hover:underline">
            Retour à l'accueil
          </Link>
        </div>
      </div>
    );
  }

  // Préparer les données pour les graphiques
  const guildChartData = profileData ? profileData.guildsData.map(guild => ({
    name: guild.guildName.length > 15 ? guild.guildName.substring(0, 15) + '...' : guild.guildName,
    xp: guild.xp,
    level: guild.level,
    messages: guild.messagesCount,
    vocal: Math.round(guild.timeInVocal / 60 * 10) / 10 // Convertir en heures
  })) : [];

  const levelDistributionData = profileData ? [
    { name: 'Niveau 1-10', value: profileData.guildsData.filter(g => g.level <= 10).length, color: '#ef4444' },
    { name: 'Niveau 11-25', value: profileData.guildsData.filter(g => g.level > 10 && g.level <= 25).length, color: '#f97316' },
    { name: 'Niveau 26-50', value: profileData.guildsData.filter(g => g.level > 25 && g.level <= 50).length, color: '#eab308' },
    { name: 'Niveau 51+', value: profileData.guildsData.filter(g => g.level > 50).length, color: '#22c55e' }
  ].filter(item => item.value > 0) : [];

  return (
    <>
      <Head>
        <title>Mon Profil - Dashboard Bot</title>
        <meta name="description" content="Profil utilisateur avec statistiques XP et niveaux" />
      </Head>

      <div className="min-h-screen bg-gray-100">
        {/* Header */}
        <div className="bg-white shadow">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-6">
              <div className="flex items-center">
                <Link href="/" className="text-blue-600 hover:text-blue-800 mr-4">
                  ← Retour
                </Link>
                <h1 className="text-2xl font-bold text-gray-900">
                  Mon Profil
                </h1>
              </div>
              <div className="flex items-center space-x-4">
                <img
                  src={session.user?.image || '/default-avatar.png'}
                  alt="Avatar"
                  className="w-10 h-10 rounded-full"
                />
                <div>
                  <div className="font-medium text-gray-900">{session.user?.name}</div>
                  <div className="text-sm text-gray-500">{session.user?.email}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Contenu principal */}
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          {profileData && (
            <>
              {/* Statistiques globales */}
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-8">
                <div className="bg-white shadow rounded-lg p-6">
                  <div className="flex items-center">
                    <div className="text-3xl">⭐</div>
                    <div className="ml-4">
                      <div className="text-2xl font-bold text-gray-900">
                        {profileData.globalStats.totalXP.toLocaleString()}
                      </div>
                      <div className="text-sm text-gray-600">XP Total</div>
                    </div>
                  </div>
                </div>
                
                <div className="bg-white shadow rounded-lg p-6">
                  <div className="flex items-center">
                    <div className="text-3xl">💬</div>
                    <div className="ml-4">
                      <div className="text-2xl font-bold text-gray-900">
                        {profileData.globalStats.totalMessages.toLocaleString()}
                      </div>
                      <div className="text-sm text-gray-600">Messages envoyés</div>
                    </div>
                  </div>
                </div>
                
                <div className="bg-white shadow rounded-lg p-6">
                  <div className="flex items-center">
                    <div className="text-3xl">🎤</div>
                    <div className="ml-4">
                      <div className="text-2xl font-bold text-gray-900">
                        {formatTime(profileData.globalStats.totalVocalTime)}
                      </div>
                      <div className="text-sm text-gray-600">Temps vocal</div>
                    </div>
                  </div>
                </div>
                
                <div className="bg-white shadow rounded-lg p-6">
                  <div className="flex items-center">
                    <div className="text-3xl">🏆</div>
                    <div className="ml-4">
                      <div className="text-2xl font-bold text-gray-900">
                        {profileData.globalStats.averageLevel}
                      </div>
                      <div className="text-sm text-gray-600">Niveau moyen</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Meilleur classement */}
              {profileData.globalStats.bestRank > 0 && (
                <div className="bg-gradient-to-r from-yellow-400 to-orange-500 shadow rounded-lg p-6 mb-8">
                  <div className="flex items-center justify-between text-white">
                    <div className="flex items-center space-x-4">
                      <div className="text-4xl">🏆</div>
                      <div>
                        <div className="text-xl font-bold">
                          Meilleur classement : #{profileData.globalStats.bestRank}
                        </div>
                        <div className="text-yellow-100">
                          Sur le serveur {profileData.globalStats.bestGuildName}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold">{profileData.globalStats.totalGuilds}</div>
                      <div className="text-yellow-100">Serveurs actifs</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Graphiques */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {/* XP par serveur */}
                <div className="bg-white shadow rounded-lg p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    XP par serveur
                  </h3>
                  {guildChartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={guildChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="name" 
                          tick={{ fontSize: 12 }}
                          interval={0}
                          angle={-45}
                          textAnchor="end"
                          height={80}
                        />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="xp" fill="#3b82f6" name="XP" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="text-center text-gray-500 py-8">
                      Aucune donnée XP disponible
                    </div>
                  )}
                </div>

                {/* Répartition des niveaux */}
                <div className="bg-white shadow rounded-lg p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Répartition des niveaux
                  </h3>
                  {levelDistributionData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={levelDistributionData}
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          dataKey="value"
                          label={({ name, value, percent }) => 
                            `${name}: ${value} (${(percent * 100).toFixed(0)}%)`
                          }
                        >
                          {levelDistributionData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="text-center text-gray-500 py-8">
                      Aucune donnée de niveau disponible
                    </div>
                  )}
                </div>
              </div>

              {/* Liste des serveurs */}
              <div className="bg-white shadow rounded-lg p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-6">
                  Mes serveurs ({profileData.guildsData.length})
                </h3>
                
                <div className="space-y-4">
                  {profileData.guildsData.map((guild) => {
                    const progress = calculateXPProgress(guild.xp, guild.currentLevelXP, guild.nextLevelXP);
                    const rankBadge = getRankBadge(guild.rank, guild.totalUsers);
                    const rankColor = getRankColor(guild.rank, guild.totalUsers);
                    
                    return (
                      <div key={guild.guildId} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <img
                              src={getGuildIconUrl(guild.guildId, guild.guildIcon)}
                              alt={`Icône de ${guild.guildName}`}
                              className="w-12 h-12 rounded-full"
                            />
                            <div>
                              <div className="flex items-center space-x-2">
                                <h4 className="font-medium text-gray-900">{guild.guildName}</h4>
                                <span className="text-lg">{rankBadge}</span>
                              </div>
                              <div className="flex items-center space-x-4 text-sm text-gray-600">
                                <span>Niveau {guild.level}</span>
                                <span className={`font-medium ${rankColor}`}>
                                  #{guild.rank}/{guild.totalUsers}
                                </span>
                                <span>{guild.messagesCount} messages</span>
                                <span>{formatTime(guild.timeInVocal)} vocal</span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="text-right">
                            <div className="font-semibold text-blue-600">
                              {guild.xp.toLocaleString()} XP
                            </div>
                            <Link
                              href={`/guilds/${guild.guildId}/leaderboard`}
                              className="text-sm text-blue-600 hover:underline"
                            >
                              Voir le leaderboard →
                            </Link>
                          </div>
                        </div>
                        
                        {/* Barre de progression XP */}
                        <div className="mt-3">
                          <div className="flex justify-between text-xs text-gray-600 mb-1">
                            <span>Niveau {guild.level}</span>
                            <span>{Math.round(progress)}% vers niveau {guild.level + 1}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${progress}%` }}
                            ></div>
                          </div>
                          <div className="flex justify-between text-xs text-gray-500 mt-1">
                            <span>{guild.currentLevelXP.toLocaleString()} XP</span>
                            <span>{guild.nextLevelXP.toLocaleString()} XP</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                {profileData.guildsData.length === 0 && (
                  <div className="text-center text-gray-500 py-8">
                    <div className="text-4xl mb-4">📊</div>
                    <p>Aucune donnée XP trouvée.</p>
                    <p className="text-sm mt-2">
                      Commencez à utiliser le bot sur vos serveurs pour voir vos statistiques ici !
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

export const getServerSideProps: GetServerSideProps = async (context) => {
  const session = await getServerSession(context.req, context.res, authOptions);
  
  if (!session) {
    return {
      redirect: {
        destination: '/auth/signin',
        permanent: false,
      },
    };
  }
  
  return {
    props: {},
  };
};