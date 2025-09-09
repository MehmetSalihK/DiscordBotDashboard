import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  MessageSquare, 
  Mic, 
  UserPlus, 
  UserMinus, 
  Shield, 
  Settings, 
  Calendar, 
  Filter, 
  Search, 
  Download,
  Eye,
  Clock,
  User,
  Hash,
  Volume2,
  VolumeX
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

interface LogEntry {
  id: string;
  type: 'message' | 'voice' | 'member_join' | 'member_leave' | 'moderation' | 'settings';
  userId: string;
  username: string;
  avatar?: string;
  action: string;
  details: string;
  channelId?: string;
  channelName?: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

interface LogStats {
  totalLogs: number;
  messageStats: {
    total: number;
    today: number;
    growth: number;
  };
  voiceStats: {
    total: number;
    activeUsers: number;
    totalMinutes: number;
  };
  memberStats: {
    joins: number;
    leaves: number;
    netGrowth: number;
  };
  activityChart: { date: string; messages: number; voice: number; members: number }[];
  topChannels: { name: string; messages: number; id: string }[];
  hourlyActivity: { hour: number; activity: number }[];
}

interface LogsTabProps {
  data: {
    logs: LogEntry[];
    stats: LogStats;
  };
  isLoading: boolean;
}

const LogsTab: React.FC<LogsTabProps> = ({ data, isLoading }) => {
  const [selectedType, setSelectedType] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateRange, setDateRange] = useState('7d');
  const [selectedChannel, setSelectedChannel] = useState<string>('all');

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const getLogIcon = (type: string) => {
    switch (type) {
      case 'message': return <MessageSquare className="h-4 w-4" />;
      case 'voice': return <Mic className="h-4 w-4" />;
      case 'member_join': return <UserPlus className="h-4 w-4" />;
      case 'member_leave': return <UserMinus className="h-4 w-4" />;
      case 'moderation': return <Shield className="h-4 w-4" />;
      case 'settings': return <Settings className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getLogColor = (type: string) => {
    switch (type) {
      case 'message': return 'text-blue-400 bg-blue-400/20';
      case 'voice': return 'text-green-400 bg-green-400/20';
      case 'member_join': return 'text-emerald-400 bg-emerald-400/20';
      case 'member_leave': return 'text-red-400 bg-red-400/20';
      case 'moderation': return 'text-yellow-400 bg-yellow-400/20';
      case 'settings': return 'text-purple-400 bg-purple-400/20';
      default: return 'text-gray-400 bg-gray-400/20';
    }
  };

  const filteredLogs = data.logs.filter(log => {
    const matchesType = selectedType === 'all' || log.type === selectedType;
    const matchesSearch = log.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         log.details.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesChannel = selectedChannel === 'all' || log.channelId === selectedChannel;
    
    return matchesType && matchesSearch && matchesChannel;
  });

  const logTypes = [
    { value: 'all', label: 'Tous', icon: Eye },
    { value: 'message', label: 'Messages', icon: MessageSquare },
    { value: 'voice', label: 'Vocal', icon: Mic },
    { value: 'member_join', label: 'Arrivées', icon: UserPlus },
    { value: 'member_leave', label: 'Départs', icon: UserMinus },
    { value: 'moderation', label: 'Modération', icon: Shield },
    { value: 'settings', label: 'Paramètres', icon: Settings }
  ];

  const StatCard = ({ icon: Icon, title, value, subtitle, trend, color = 'blue' }: {
    icon: any;
    title: string;
    value: string | number;
    subtitle?: string;
    trend?: number;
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
          {trend !== undefined && (
            <p className={`text-xs mt-1 ${
              trend > 0 ? 'text-green-400' : trend < 0 ? 'text-red-400' : 'text-gray-400'
            }`}>
              {trend > 0 ? '+' : ''}{trend}% vs hier
            </p>
          )}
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
          icon={MessageSquare}
          title="Messages aujourd'hui"
          value={data.stats.messageStats.today.toLocaleString()}
          subtitle={`${data.stats.messageStats.total.toLocaleString()} total`}
          trend={data.stats.messageStats.growth}
          color="blue"
        />
        <StatCard
          icon={Volume2}
          title="Utilisateurs vocaux"
          value={data.stats.voiceStats.activeUsers}
          subtitle={`${Math.round(data.stats.voiceStats.totalMinutes / 60)}h total`}
          color="green"
        />
        <StatCard
          icon={UserPlus}
          title="Nouveaux membres"
          value={data.stats.memberStats.joins}
          subtitle={`${data.stats.memberStats.leaves} départs`}
          trend={data.stats.memberStats.netGrowth}
          color="emerald"
        />
        <StatCard
          icon={Clock}
          title="Logs totaux"
          value={data.stats.totalLogs.toLocaleString()}
          subtitle="Derniers 30 jours"
          color="purple"
        />
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activité au fil du temps */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-gray-800 rounded-lg p-6 border border-gray-700"
        >
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
            <Calendar className="h-5 w-5 mr-2 text-blue-400" />
            Activité (7 derniers jours)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.stats.activityChart}>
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
                <Line type="monotone" dataKey="messages" stroke="#3B82F6" strokeWidth={2} name="Messages" />
                <Line type="monotone" dataKey="voice" stroke="#10B981" strokeWidth={2} name="Vocal" />
                <Line type="monotone" dataKey="members" stroke="#8B5CF6" strokeWidth={2} name="Membres" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Activité par heure */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-gray-800 rounded-lg p-6 border border-gray-700"
        >
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
            <Clock className="h-5 w-5 mr-2 text-purple-400" />
            Activité par heure
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.stats.hourlyActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="hour" stroke="#9CA3AF" />
                <YAxis stroke="#9CA3AF" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1F2937',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#F9FAFB'
                  }}
                />
                <Bar dataKey="activity" fill="#8B5CF6" name="Activité" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Top Channels */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-800 rounded-lg p-6 border border-gray-700"
      >
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
          <Hash className="h-5 w-5 mr-2 text-blue-400" />
          Channels les plus actifs
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.stats.topChannels.map((channel, index) => (
            <div key={channel.id} className="bg-gray-700 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white font-medium">#{channel.name}</p>
                  <p className="text-gray-400 text-sm">{channel.messages.toLocaleString()} messages</p>
                </div>
                <div className="text-2xl font-bold text-blue-400">#{index + 1}</div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Filtres et Timeline */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-800 rounded-lg border border-gray-700"
      >
        <div className="p-6 border-b border-gray-700">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <h3 className="text-lg font-semibold text-white flex items-center">
              <Clock className="h-5 w-5 mr-2 text-blue-400" />
              Timeline des événements
            </h3>
            
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Rechercher..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <select
                value={selectedChannel}
                onChange={(e) => setSelectedChannel(e.target.value)}
                className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Tous les channels</option>
                {data.stats.topChannels.map(channel => (
                  <option key={channel.id} value={channel.id}>#{channel.name}</option>
                ))}
              </select>
              
              <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center">
                <Download className="h-4 w-4 mr-2" />
                Exporter
              </button>
            </div>
          </div>
          
          {/* Filtres par type */}
          <div className="flex flex-wrap gap-2 mt-4">
            {logTypes.map(type => {
              const Icon = type.icon;
              return (
                <button
                  key={type.value}
                  onClick={() => setSelectedType(type.value)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center ${
                    selectedType === type.value
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {type.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-6">
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {filteredLogs.length === 0 ? (
              <div className="text-center py-8">
                <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-400">Aucun log trouvé avec ces filtres</p>
              </div>
            ) : (
              filteredLogs.map((log, index) => (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-start space-x-4 p-4 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors"
                >
                  <div className={`p-2 rounded-lg ${getLogColor(log.type)}`}>
                    {getLogIcon(log.type)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <p className="text-white font-medium">{log.username}</p>
                        <span className="text-gray-400 text-sm">{log.action}</span>
                        {log.channelName && (
                          <span className="text-blue-400 text-sm">#{log.channelName}</span>
                        )}
                      </div>
                      <span className="text-gray-400 text-xs">
                        {new Date(log.timestamp).toLocaleString('fr-FR')}
                      </span>
                    </div>
                    
                    <p className="text-gray-300 text-sm mt-1">{log.details}</p>
                    
                    {log.metadata && Object.keys(log.metadata).length > 0 && (
                      <div className="mt-2 text-xs text-gray-400">
                        {Object.entries(log.metadata).map(([key, value]) => (
                          <span key={key} className="mr-4">
                            {key}: {String(value)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default LogsTab;