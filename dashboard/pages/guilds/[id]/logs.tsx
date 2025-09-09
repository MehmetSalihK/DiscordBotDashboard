// dashboard/pages/guilds/[id]/logs.tsx
// Page des logs et statistiques d'une guild

import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useSession } from 'next-auth/react';
import Head from 'next/head';
import Link from 'next/link';
import { GetServerSideProps } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../api/auth/[...nextauth]';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

// Interface pour les statistiques utilisateur
interface UserStats {
  userId: string;
  username: string;
  discriminator: string;
  avatar: string | null;
  messagesCount: number;
  timeInVocal: number;
  xp: number;
  level: number;
  status?: 'online' | 'idle' | 'dnd' | 'offline';
}

// Interface pour les statistiques globales
interface GlobalStats {
  totalMessages: number;
  totalVocalTime: number;
  totalUsers: number;
  averageLevel: number;
  topMessager: UserStats | null;
  topVocalUser: UserStats | null;
}

// Interface pour les statistiques de statut
interface StatusStats {
  online: number;
  idle: number;
  dnd: number;
  offline: number;
  total: number;
}

// Interface pour la réponse complète
interface LogsResponse {
  globalStats: GlobalStats;
  statusStats: StatusStats;
  topUsers: {
    byMessages: UserStats[];
    byVocalTime: UserStats[];
    byXP: UserStats[];
  };
  recentActivity: {
    newUsers: number;
    activeUsers: number;
    period: string;
  };
}

interface LogsPageProps {
  guildId: string;
}

export default function GuildLogsPage({ guildId }: LogsPageProps) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [logs, setLogs] = useState<LogsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'activity'>('overview');

  // Charger les données des logs
  useEffect(() => {
    if (status === 'loading') return;
    if (!session) {
      router.push('/auth/signin');
      return;
    }

    loadLogs();
  }, [session, status, guildId]);

  const loadLogs = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/guilds/${guildId}/logs`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erreur lors du chargement des logs');
      }

      const data = await response.json();
      setLogs(data);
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

  const getAvatarUrl = (userId: string, avatar: string | null): string => {
    if (avatar) {
      return `https://cdn.discordapp.com/avatars/${userId}/${avatar}.png?size=64`;
    }
    return `https://cdn.discordapp.com/embed/avatars/${parseInt(userId) % 5}.png`;
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'online': return '#43a047';
      case 'idle': return '#ffa726';
      case 'dnd': return '#e53935';
      case 'offline': return '#757575';
      default: return '#757575';
    }
  };

  const getStatusLabel = (status: string): string => {
    switch (status) {
      case 'online': return 'En ligne';
      case 'idle': return 'Absent';
      case 'dnd': return 'Ne pas déranger';
      case 'offline': return 'Hors ligne';
      default: return status;
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement des logs...</p>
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
  const statusChartData = logs ? [
    { name: 'En ligne', value: logs.statusStats.online, color: '#43a047' },
    { name: 'Absent', value: logs.statusStats.idle, color: '#ffa726' },
    { name: 'Ne pas déranger', value: logs.statusStats.dnd, color: '#e53935' },
    { name: 'Hors ligne', value: logs.statusStats.offline, color: '#757575' }
  ].filter(item => item.value > 0) : [];

  const topUsersChartData = logs ? logs.topUsers.byXP.slice(0, 5).map(user => ({
    name: user.username,
    xp: user.xp,
    messages: user.messagesCount,
    vocal: Math.round(user.timeInVocal / 60 * 10) / 10 // Convertir en heures
  })) : [];

  return (
    <>
      <Head>
        <title>Logs et Statistiques - Dashboard Bot</title>
        <meta name="description" content="Statistiques et logs du serveur Discord" />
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
                  Logs et Statistiques
                </h1>
              </div>
              <div className="flex items-center space-x-4">
                <Link
                  href={`/guilds/${guildId}/settings`}
                  className="text-blue-600 hover:text-blue-800"
                >
                  Paramètres
                </Link>
                <Link
                  href={`/guilds/${guildId}/leaderboard`}
                  className="text-blue-600 hover:text-blue-800"
                >
                  Leaderboard
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Contenu principal */}
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          {/* Onglets */}
          <div className="bg-white shadow rounded-lg mb-6">
            <div className="border-b border-gray-200">
              <nav className="-mb-px flex space-x-8 px-6">
                {[
                  { id: 'overview', label: 'Vue d\'ensemble', icon: '📊' },
                  { id: 'users', label: 'Top utilisateurs', icon: '👥' },
                  { id: 'activity', label: 'Activité récente', icon: '📈' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`py-4 px-1 border-b-2 font-medium text-sm ${
                      activeTab === tab.id
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <span className="mr-2">{tab.icon}</span>
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {logs && (
            <>
              {/* Vue d'ensemble */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Statistiques globales */}
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="bg-white shadow rounded-lg p-6">
                      <div className="flex items-center">
                        <div className="text-3xl">💬</div>
                        <div className="ml-4">
                          <div className="text-2xl font-bold text-gray-900">
                            {logs.globalStats.totalMessages.toLocaleString()}
                          </div>
                          <div className="text-sm text-gray-600">Messages totaux</div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-white shadow rounded-lg p-6">
                      <div className="flex items-center">
                        <div className="text-3xl">🎤</div>
                        <div className="ml-4">
                          <div className="text-2xl font-bold text-gray-900">
                            {formatTime(logs.globalStats.totalVocalTime)}
                          </div>
                          <div className="text-sm text-gray-600">Temps vocal total</div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-white shadow rounded-lg p-6">
                      <div className="flex items-center">
                        <div className="text-3xl">👥</div>
                        <div className="ml-4">
                          <div className="text-2xl font-bold text-gray-900">
                            {logs.globalStats.totalUsers}
                          </div>
                          <div className="text-sm text-gray-600">Utilisateurs actifs</div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-white shadow rounded-lg p-6">
                      <div className="flex items-center">
                        <div className="text-3xl">⭐</div>
                        <div className="ml-4">
                          <div className="text-2xl font-bold text-gray-900">
                            {logs.globalStats.averageLevel}
                          </div>
                          <div className="text-sm text-gray-600">Niveau moyen</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Graphiques */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Répartition des statuts */}
                    <div className="bg-white shadow rounded-lg p-6">
                      <h3 className="text-lg font-medium text-gray-900 mb-4">
                        Répartition des statuts
                      </h3>
                      {statusChartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                          <PieChart>
                            <Pie
                              data={statusChartData}
                              cx="50%"
                              cy="50%"
                              outerRadius={80}
                              dataKey="value"
                              label={({ name, value, percent }) => 
                                `${name}: ${value} (${(percent * 100).toFixed(0)}%)`
                              }
                            >
                              {statusChartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="text-center text-gray-500 py-8">
                          Aucune donnée de statut disponible
                        </div>
                      )}
                    </div>

                    {/* Top utilisateurs par XP */}
                    <div className="bg-white shadow rounded-lg p-6">
                      <h3 className="text-lg font-medium text-gray-900 mb-4">
                        Top 5 utilisateurs (XP)
                      </h3>
                      {topUsersChartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                          <BarChart data={topUsersChartData}>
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
                            <Legend />
                            <Bar dataKey="xp" fill="#3b82f6" name="XP" />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="text-center text-gray-500 py-8">
                          Aucune donnée utilisateur disponible
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Top utilisateurs */}
              {activeTab === 'users' && (
                <div className="space-y-6">
                  {/* Top par messages */}
                  <div className="bg-white shadow rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                      🏆 Top utilisateurs par messages
                    </h3>
                    <div className="space-y-3">
                      {logs.topUsers.byMessages.map((user, index) => (
                        <div key={user.userId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <div className="text-lg font-bold text-gray-500 w-8">
                              #{index + 1}
                            </div>
                            <img
                              src={getAvatarUrl(user.userId, user.avatar)}
                              alt={`Avatar de ${user.username}`}
                              className="w-10 h-10 rounded-full"
                            />
                            <div>
                              <div className="font-medium text-gray-900">
                                {user.username}
                                {user.discriminator !== '0' && (
                                  <span className="text-gray-500">#{user.discriminator}</span>
                                )}
                              </div>
                              <div className="text-sm text-gray-500">Niveau {user.level}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-semibold text-blue-600">
                              {user.messagesCount.toLocaleString()} messages
                            </div>
                            <div className="text-sm text-gray-500">
                              {user.xp.toLocaleString()} XP
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Top par temps vocal */}
                  <div className="bg-white shadow rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                      🎤 Top utilisateurs par temps vocal
                    </h3>
                    <div className="space-y-3">
                      {logs.topUsers.byVocalTime.map((user, index) => (
                        <div key={user.userId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <div className="text-lg font-bold text-gray-500 w-8">
                              #{index + 1}
                            </div>
                            <img
                              src={getAvatarUrl(user.userId, user.avatar)}
                              alt={`Avatar de ${user.username}`}
                              className="w-10 h-10 rounded-full"
                            />
                            <div>
                              <div className="font-medium text-gray-900">
                                {user.username}
                                {user.discriminator !== '0' && (
                                  <span className="text-gray-500">#{user.discriminator}</span>
                                )}
                              </div>
                              <div className="text-sm text-gray-500">Niveau {user.level}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-semibold text-green-600">
                              {formatTime(user.timeInVocal)}
                            </div>
                            <div className="text-sm text-gray-500">
                              {user.xp.toLocaleString()} XP
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Activité récente */}
              {activeTab === 'activity' && (
                <div className="space-y-6">
                  <div className="bg-white shadow rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                      📈 Activité récente ({logs.recentActivity.period})
                    </h3>
                    
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                      <div className="bg-blue-50 rounded-lg p-6">
                        <div className="flex items-center">
                          <div className="text-3xl">👋</div>
                          <div className="ml-4">
                            <div className="text-2xl font-bold text-blue-600">
                              {logs.recentActivity.newUsers}
                            </div>
                            <div className="text-sm text-blue-800">Nouveaux utilisateurs</div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="bg-green-50 rounded-lg p-6">
                        <div className="flex items-center">
                          <div className="text-3xl">⚡</div>
                          <div className="ml-4">
                            <div className="text-2xl font-bold text-green-600">
                              {logs.recentActivity.activeUsers}
                            </div>
                            <div className="text-sm text-green-800">Utilisateurs actifs</div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-6 text-sm text-gray-600">
                      <p>
                        <strong>Nouveaux utilisateurs :</strong> Utilisateurs qui ont rejoint le système XP pour la première fois.
                      </p>
                      <p className="mt-2">
                        <strong>Utilisateurs actifs :</strong> Utilisateurs qui ont gagné de l'XP récemment.
                      </p>
                    </div>
                  </div>

                  {/* Champions actuels */}
                  {(logs.globalStats.topMessager || logs.globalStats.topVocalUser) && (
                    <div className="bg-white shadow rounded-lg p-6">
                      <h3 className="text-lg font-medium text-gray-900 mb-4">
                        🏆 Champions actuels
                      </h3>
                      
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                        {logs.globalStats.topMessager && (
                          <div className="bg-yellow-50 rounded-lg p-6">
                            <div className="flex items-center space-x-4">
                              <img
                                src={getAvatarUrl(logs.globalStats.topMessager.userId, logs.globalStats.topMessager.avatar)}
                                alt={`Avatar de ${logs.globalStats.topMessager.username}`}
                                className="w-16 h-16 rounded-full"
                              />
                              <div>
                                <div className="text-lg font-bold text-yellow-800">
                                  👑 Roi des messages
                                </div>
                                <div className="font-medium text-gray-900">
                                  {logs.globalStats.topMessager.username}
                                </div>
                                <div className="text-sm text-gray-600">
                                  {logs.globalStats.topMessager.messagesCount.toLocaleString()} messages
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                        
                        {logs.globalStats.topVocalUser && (
                          <div className="bg-purple-50 rounded-lg p-6">
                            <div className="flex items-center space-x-4">
                              <img
                                src={getAvatarUrl(logs.globalStats.topVocalUser.userId, logs.globalStats.topVocalUser.avatar)}
                                alt={`Avatar de ${logs.globalStats.topVocalUser.username}`}
                                className="w-16 h-16 rounded-full"
                              />
                              <div>
                                <div className="text-lg font-bold text-purple-800">
                                  🎤 Roi du vocal
                                </div>
                                <div className="font-medium text-gray-900">
                                  {logs.globalStats.topVocalUser.username}
                                </div>
                                <div className="text-sm text-gray-600">
                                  {formatTime(logs.globalStats.topVocalUser.timeInVocal)}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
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
  
  const { id } = context.params!;
  
  return {
    props: {
      guildId: id as string,
    },
  };
};