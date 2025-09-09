// dashboard/pages/guilds/[id]/leaderboard.tsx
// Page du leaderboard XP d'une guild

import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useSession } from 'next-auth/react';
import Head from 'next/head';
import Link from 'next/link';
import { GetServerSideProps } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../api/auth/[...nextauth]';

// Interface pour les entrées du leaderboard
interface LeaderboardEntry {
  userId: string;
  username: string;
  discriminator: string;
  avatar: string | null;
  xp: number;
  level: number;
  messagesCount: number;
  timeInVocal: number;
  rank: number;
}

// Interface pour la réponse du leaderboard
interface LeaderboardResponse {
  entries: LeaderboardEntry[];
  totalUsers: number;
  currentPage: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

interface LeaderboardPageProps {
  guildId: string;
}

export default function GuildLeaderboardPage({ guildId }: LeaderboardPageProps) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState<'xp' | 'level' | 'messages' | 'vocal'>('xp');
  const [limit, setLimit] = useState(10);

  // Charger les données du leaderboard
  useEffect(() => {
    if (status === 'loading') return;
    if (!session) {
      router.push('/auth/signin');
      return;
    }

    loadLeaderboard();
  }, [session, status, guildId, currentPage, sortBy, limit]);

  const loadLeaderboard = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `/api/guilds/${guildId}/leaderboard?page=${currentPage}&limit=${limit}&sortBy=${sortBy}`
      );
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erreur lors du chargement du leaderboard');
      }

      const data = await response.json();
      setLeaderboard(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  const handleSortChange = (newSort: 'xp' | 'level' | 'messages' | 'vocal') => {
    setSortBy(newSort);
    setCurrentPage(1); // Reset à la première page
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setCurrentPage(1); // Reset à la première page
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

  const getRankEmoji = (rank: number): string => {
    switch (rank) {
      case 1: return '🥇';
      case 2: return '🥈';
      case 3: return '🥉';
      default: return `#${rank}`;
    }
  };

  const getSortLabel = (sort: string): string => {
    switch (sort) {
      case 'xp': return 'XP';
      case 'level': return 'Niveau';
      case 'messages': return 'Messages';
      case 'vocal': return 'Temps vocal';
      default: return sort;
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement du leaderboard...</p>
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

  return (
    <>
      <Head>
        <title>Leaderboard - Dashboard Bot</title>
        <meta name="description" content="Classement XP du serveur Discord" />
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
                  Leaderboard XP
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
                  href={`/guilds/${guildId}/logs`}
                  className="text-blue-600 hover:text-blue-800"
                >
                  Logs
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Contenu principal */}
        <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          {/* Contrôles */}
          <div className="bg-white shadow rounded-lg p-6 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center space-x-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Trier par
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) => handleSortChange(e.target.value as any)}
                    className="border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="xp">XP</option>
                    <option value="level">Niveau</option>
                    <option value="messages">Messages</option>
                    <option value="vocal">Temps vocal</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Résultats par page
                  </label>
                  <select
                    value={limit}
                    onChange={(e) => handleLimitChange(parseInt(e.target.value))}
                    className="border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>
              
              {leaderboard && (
                <div className="text-sm text-gray-600">
                  {leaderboard.totalUsers} utilisateur{leaderboard.totalUsers > 1 ? 's' : ''} au total
                </div>
              )}
            </div>
          </div>

          {/* Leaderboard */}
          {leaderboard && leaderboard.entries.length > 0 ? (
            <div className="bg-white shadow rounded-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-medium text-gray-900">
                  Classement - {getSortLabel(sortBy)}
                </h2>
              </div>
              
              <div className="divide-y divide-gray-200">
                {leaderboard.entries.map((entry) => (
                  <div key={entry.userId} className="px-6 py-4 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="text-2xl font-bold text-gray-500 w-12">
                          {getRankEmoji(entry.rank)}
                        </div>
                        
                        <img
                          src={getAvatarUrl(entry.userId, entry.avatar)}
                          alt={`Avatar de ${entry.username}`}
                          className="w-12 h-12 rounded-full"
                        />
                        
                        <div>
                          <div className="text-lg font-medium text-gray-900">
                            {entry.username}
                            {entry.discriminator !== '0' && (
                              <span className="text-gray-500">#{entry.discriminator}</span>
                            )}
                          </div>
                          <div className="text-sm text-gray-500">
                            Niveau {entry.level}
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <div className="text-lg font-semibold text-blue-600">
                          {entry.xp.toLocaleString()} XP
                        </div>
                        <div className="text-sm text-gray-500 space-x-4">
                          <span>{entry.messagesCount} messages</span>
                          <span>{formatTime(entry.timeInVocal)} vocal</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white shadow rounded-lg p-8 text-center">
              <div className="text-gray-400 text-6xl mb-4">📊</div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Aucune donnée disponible
              </h3>
              <p className="text-gray-600">
                Il n'y a pas encore d'utilisateurs avec de l'XP sur ce serveur.
              </p>
            </div>
          )}

          {/* Pagination */}
          {leaderboard && leaderboard.totalPages > 1 && (
            <div className="bg-white shadow rounded-lg p-6 mt-6">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Page {leaderboard.currentPage} sur {leaderboard.totalPages}
                </div>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={!leaderboard.hasPreviousPage}
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Précédent
                  </button>
                  
                  {/* Pages */}
                  {Array.from({ length: Math.min(5, leaderboard.totalPages) }, (_, i) => {
                    let pageNum;
                    if (leaderboard.totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= leaderboard.totalPages - 2) {
                      pageNum = leaderboard.totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    
                    return (
                      <button
                        key={pageNum}
                        onClick={() => handlePageChange(pageNum)}
                        className={`px-3 py-2 border rounded-md text-sm font-medium ${
                          pageNum === currentPage
                            ? 'border-blue-500 bg-blue-50 text-blue-600'
                            : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={!leaderboard.hasNextPage}
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Suivant
                  </button>
                </div>
              </div>
            </div>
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