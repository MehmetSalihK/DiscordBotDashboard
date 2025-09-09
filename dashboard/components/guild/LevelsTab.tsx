import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Trophy, 
  Star, 
  TrendingUp, 
  Users, 
  MessageSquare, 
  Zap,
  Search,
  Filter,
  Award,
  Crown,
  Medal
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

interface UserLevel {
  userId: string;
  username: string;
  avatar?: string;
  level: number;
  xp: number;
  xpForNextLevel: number;
  totalXp: number;
  messagesCount: number;
  rank: number;
  lastActive: Date;
}

interface LevelStats {
  totalUsers: number;
  averageLevel: number;
  highestLevel: number;
  totalXpGiven: number;
  xpDistribution: { level: number; users: number }[];
  xpGrowth: { date: string; xp: number }[];
  topUsers: UserLevel[];
  recentLevelUps: {
    userId: string;
    username: string;
    level: number;
    timestamp: Date;
  }[];
}

interface LevelsTabProps {
  data: LevelStats;
  isLoading: boolean;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

const LevelsTab: React.FC<LevelsTabProps> = ({ 
  data, 
  isLoading, 
  currentPage, 
  totalPages, 
  onPageChange 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('rank');

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500"></div>
      </div>
    );
  }

  const calculateXpProgress = (user: UserLevel) => {
    const currentLevelXp = user.xp;
    const nextLevelXp = user.xpForNextLevel;
    return (currentLevelXp / nextLevelXp) * 100;
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Crown className="h-6 w-6 text-yellow-400" />;
      case 2: return <Medal className="h-6 w-6 text-gray-300" />;
      case 3: return <Award className="h-6 w-6 text-amber-600" />;
      default: return <span className="text-lg font-bold text-gray-400">#{rank}</span>;
    }
  };

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1: return 'border-yellow-400 bg-yellow-400/10';
      case 2: return 'border-gray-300 bg-gray-300/10';
      case 3: return 'border-amber-600 bg-amber-600/10';
      default: return 'border-gray-600 bg-gray-800';
    }
  };

  const filteredUsers = data.topUsers.filter(user => 
    user.username.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => {
    switch (sortBy) {
      case 'rank': return a.rank - b.rank;
      case 'level': return b.level - a.level;
      case 'xp': return b.totalXp - a.totalXp;
      case 'messages': return b.messagesCount - a.messagesCount;
      default: return a.rank - b.rank;
    }
  });

  const StatCard = ({ icon: Icon, title, value, subtitle, color = 'blue' }: {
    icon: any;
    title: string;
    value: string | number;
    subtitle?: string;
    color?: string;
  }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-800 rounded-lg p-6 border border-gray-700 hover:border-gray-600 transition-colors"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-400 text-sm font-medium">{title}</p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
          {subtitle && <p className="text-gray-500 text-xs mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-lg bg-${color}-500/20`}>
          <Icon className={`h-6 w-6 text-${color}-400`} />
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className="space-y-6">
      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={Users}
          title="Utilisateurs actifs"
          value={data.totalUsers.toLocaleString()}
          subtitle="Avec au moins 1 XP"
          color="blue"
        />
        <StatCard
          icon={Star}
          title="Niveau moyen"
          value={data.averageLevel.toFixed(1)}
          subtitle="Moyenne du serveur"
          color="purple"
        />
        <StatCard
          icon={Trophy}
          title="Niveau max"
          value={data.highestLevel}
          subtitle="Plus haut niveau atteint"
          color="yellow"
        />
        <StatCard
          icon={Zap}
          title="XP total"
          value={data.totalXpGiven.toLocaleString()}
          subtitle="Distribué sur le serveur"
          color="green"
        />
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Distribution des niveaux */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-gray-800 rounded-lg p-6 border border-gray-700"
        >
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
            <Trophy className="h-5 w-5 mr-2 text-yellow-400" />
            Distribution des niveaux
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.xpDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="level" stroke="#9CA3AF" />
                <YAxis stroke="#9CA3AF" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1F2937',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#F9FAFB'
                  }}
                />
                <Bar dataKey="users" fill="#F59E0B" name="Utilisateurs" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Croissance XP */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-gray-800 rounded-lg p-6 border border-gray-700"
        >
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
            <TrendingUp className="h-5 w-5 mr-2 text-green-400" />
            Croissance XP (30 jours)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.xpGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="date" stroke="#9CA3AF" />
                <YAxis stroke="#9CA3AF" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1F2937',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#F9FAFB'
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="xp" 
                  stroke="#10B981" 
                  strokeWidth={3}
                  name="XP distribué"
                  dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Leaderboard */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-800 rounded-lg border border-gray-700"
      >
        <div className="p-6 border-b border-gray-700">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h3 className="text-lg font-semibold text-white flex items-center">
              <Trophy className="h-5 w-5 mr-2 text-yellow-400" />
              Classement
            </h3>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Rechercher un utilisateur..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
              >
                <option value="rank">Classement</option>
                <option value="level">Niveau</option>
                <option value="xp">XP Total</option>
                <option value="messages">Messages</option>
              </select>
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="space-y-4">
            {filteredUsers.map((user, index) => (
              <motion.div
                key={user.userId}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`p-4 rounded-lg border-2 transition-all hover:scale-[1.02] ${
                  getRankColor(user.rank)
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center justify-center w-12 h-12">
                      {getRankIcon(user.rank)}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <h4 className="text-lg font-semibold text-white">
                          {user.username}
                        </h4>
                        <span className="text-sm text-gray-400">
                          #{user.rank}
                        </span>
                      </div>
                      
                      <div className="flex items-center space-x-4 mt-1">
                        <span className="text-sm text-gray-300">
                          Niveau {user.level}
                        </span>
                        <span className="text-sm text-gray-400">
                          {user.totalXp.toLocaleString()} XP total
                        </span>
                        <span className="text-sm text-gray-400">
                          {user.messagesCount.toLocaleString()} messages
                        </span>
                      </div>
                      
                      {/* Barre de progression */}
                      <div className="mt-2">
                        <div className="flex justify-between text-xs text-gray-400 mb-1">
                          <span>{user.xp.toLocaleString()} XP</span>
                          <span>{user.xpForNextLevel.toLocaleString()} XP</span>
                        </div>
                        <div className="w-full bg-gray-700 rounded-full h-2">
                          <div
                            className="bg-gradient-to-r from-yellow-400 to-yellow-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${calculateXpProgress(user)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-2xl font-bold text-yellow-400">
                      {user.level}
                    </div>
                    <div className="text-xs text-gray-400">
                      Niveau
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center space-x-2 mt-6">
              <button
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-3 py-2 bg-gray-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-600 transition-colors"
              >
                Précédent
              </button>
              
              <div className="flex space-x-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const page = i + 1;
                  return (
                    <button
                      key={page}
                      onClick={() => onPageChange(page)}
                      className={`px-3 py-2 rounded-lg transition-colors ${
                        currentPage === page
                          ? 'bg-yellow-500 text-black font-semibold'
                          : 'bg-gray-700 text-white hover:bg-gray-600'
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}
              </div>
              
              <button
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-3 py-2 bg-gray-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-600 transition-colors"
              >
                Suivant
              </button>
            </div>
          )}
        </div>
      </motion.div>

      {/* Montées de niveau récentes */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-800 rounded-lg p-6 border border-gray-700"
      >
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
          <Star className="h-5 w-5 mr-2 text-purple-400" />
          Montées de niveau récentes
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.recentLevelUps.map((levelUp, index) => (
            <motion.div
              key={`${levelUp.userId}-${levelUp.timestamp}`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.1 }}
              className="bg-gray-700 rounded-lg p-4 border border-purple-500/30"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white font-medium">{levelUp.username}</p>
                  <p className="text-purple-400 text-sm font-semibold">
                    Niveau {levelUp.level}
                  </p>
                  <p className="text-gray-400 text-xs">
                    {new Date(levelUp.timestamp).toLocaleDateString('fr-FR')}
                  </p>
                </div>
                <Star className="h-8 w-8 text-purple-400" />
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export default LevelsTab;