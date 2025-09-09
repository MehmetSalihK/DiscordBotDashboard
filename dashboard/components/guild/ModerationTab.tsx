import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Shield, 
  Ban, 
  UserX, 
  Volume2, 
  VolumeX, 
  AlertTriangle, 
  Clock, 
  Search,
  Filter,
  MoreVertical,
  Eye,
  MessageSquare
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface ModerationAction {
  id: string;
  type: 'kick' | 'ban' | 'mute' | 'warn' | 'unmute' | 'unban';
  targetUserId: string;
  targetUsername: string;
  moderatorId: string;
  moderatorUsername: string;
  reason: string;
  duration?: number; // en minutes pour mute
  timestamp: Date;
  active: boolean;
}

interface ModerationStats {
  totalActions: number;
  actionsToday: number;
  actionsByType: { type: string; count: number; color: string }[];
  actionsByDay: { date: string; kicks: number; bans: number; mutes: number; warns: number }[];
  topModerators: { userId: string; username: string; actions: number }[];
  activeMutes: ModerationAction[];
  activeBans: ModerationAction[];
  recentActions: ModerationAction[];
}

interface ModerationTabProps {
  data: ModerationStats;
  isLoading: boolean;
  onExecuteAction: (action: { type: string; userId: string; reason: string; duration?: number }) => Promise<void>;
}

const ModerationTab: React.FC<ModerationTabProps> = ({ data, isLoading, onExecuteAction }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [showActionModal, setShowActionModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<{ id: string; username: string } | null>(null);
  const [actionType, setActionType] = useState<string>('');
  const [reason, setReason] = useState('');
  const [duration, setDuration] = useState(60);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500"></div>
      </div>
    );
  }

  const handleExecuteAction = async () => {
    if (!selectedUser || !actionType || !reason.trim()) return;

    try {
      await onExecuteAction({
        type: actionType,
        userId: selectedUser.id,
        reason: reason.trim(),
        duration: actionType === 'mute' ? duration : undefined
      });
      
      setShowActionModal(false);
      setSelectedUser(null);
      setActionType('');
      setReason('');
      setDuration(60);
    } catch (error) {
      console.error('Erreur lors de l\'exécution de l\'action:', error);
    }
  };

  const getActionIcon = (type: string) => {
    switch (type) {
      case 'kick': return <UserX className="h-4 w-4" />;
      case 'ban': return <Ban className="h-4 w-4" />;
      case 'mute': return <VolumeX className="h-4 w-4" />;
      case 'warn': return <AlertTriangle className="h-4 w-4" />;
      case 'unmute': return <Volume2 className="h-4 w-4" />;
      case 'unban': return <Shield className="h-4 w-4" />;
      default: return <Shield className="h-4 w-4" />;
    }
  };

  const getActionColor = (type: string) => {
    switch (type) {
      case 'kick': return 'text-orange-400';
      case 'ban': return 'text-red-400';
      case 'mute': return 'text-yellow-400';
      case 'warn': return 'text-blue-400';
      case 'unmute': return 'text-green-400';
      case 'unban': return 'text-green-400';
      default: return 'text-gray-400';
    }
  };

  const filteredActions = data.recentActions.filter(action => {
    const matchesSearch = action.targetUsername.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         action.moderatorUsername.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === 'all' || action.type === filterType;
    return matchesSearch && matchesFilter;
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
          icon={Shield}
          title="Actions totales"
          value={data.totalActions.toLocaleString()}
          subtitle="Toutes les actions de modération"
          color="blue"
        />
        <StatCard
          icon={Clock}
          title="Actions aujourd'hui"
          value={data.actionsToday}
          subtitle="Dernières 24 heures"
          color="green"
        />
        <StatCard
          icon={VolumeX}
          title="Mutes actifs"
          value={data.activeMutes.length}
          subtitle="Membres actuellement mutés"
          color="yellow"
        />
        <StatCard
          icon={Ban}
          title="Bans actifs"
          value={data.activeBans.length}
          subtitle="Membres bannis"
          color="red"
        />
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Actions par type */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-gray-800 rounded-lg p-6 border border-gray-700"
        >
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
            <Shield className="h-5 w-5 mr-2 text-blue-400" />
            Actions par type
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.actionsByType}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="count"
                >
                  {data.actionsByType.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1F2937',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#F9FAFB'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4">
            {data.actionsByType.map((item, index) => (
              <div key={index} className="flex items-center">
                <div
                  className="w-3 h-3 rounded-full mr-2"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-sm text-gray-300 capitalize">
                  {item.type}: {item.count}
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Activité de modération */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-gray-800 rounded-lg p-6 border border-gray-700"
        >
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
            <Clock className="h-5 w-5 mr-2 text-green-400" />
            Activité des 7 derniers jours
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.actionsByDay}>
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
                <Bar dataKey="warns" stackId="a" fill="#3B82F6" name="Avertissements" />
                <Bar dataKey="mutes" stackId="a" fill="#F59E0B" name="Mutes" />
                <Bar dataKey="kicks" stackId="a" fill="#F97316" name="Kicks" />
                <Bar dataKey="bans" stackId="a" fill="#EF4444" name="Bans" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Actions récentes */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-800 rounded-lg border border-gray-700"
      >
        <div className="p-6 border-b border-gray-700">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h3 className="text-lg font-semibold text-white flex items-center">
              <MessageSquare className="h-5 w-5 mr-2 text-purple-400" />
              Actions récentes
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
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Tous les types</option>
                <option value="warn">Avertissements</option>
                <option value="mute">Mutes</option>
                <option value="kick">Kicks</option>
                <option value="ban">Bans</option>
                <option value="unmute">Unmutes</option>
                <option value="unban">Unbans</option>
              </select>
            </div>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Action
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Utilisateur
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Modérateur
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Raison
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Statut
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {filteredActions.map((action) => (
                <tr key={action.id} className="hover:bg-gray-700/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className={`flex items-center ${getActionColor(action.type)}`}>
                      {getActionIcon(action.type)}
                      <span className="ml-2 text-sm font-medium capitalize">
                        {action.type}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-white font-medium">
                      {action.targetUsername}
                    </div>
                    <div className="text-xs text-gray-400">
                      ID: {action.targetUserId}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-300">
                      {action.moderatorUsername}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-300 max-w-xs truncate">
                      {action.reason}
                    </div>
                    {action.duration && (
                      <div className="text-xs text-gray-400">
                        Durée: {action.duration} min
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-300">
                      {new Date(action.timestamp).toLocaleDateString('fr-FR')}
                    </div>
                    <div className="text-xs text-gray-400">
                      {new Date(action.timestamp).toLocaleTimeString('fr-FR')}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      action.active 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {action.active ? 'Actif' : 'Expiré'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {filteredActions.length === 0 && (
          <div className="p-8 text-center">
            <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-400">Aucune action trouvée</p>
          </div>
        )}
      </motion.div>

      {/* Top modérateurs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-800 rounded-lg p-6 border border-gray-700"
      >
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
          <Shield className="h-5 w-5 mr-2 text-yellow-400" />
          Top modérateurs
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.topModerators.map((moderator, index) => (
            <div key={moderator.userId} className="bg-gray-700 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white font-medium">{moderator.username}</p>
                  <p className="text-gray-400 text-sm">{moderator.actions} actions</p>
                </div>
                <div className="text-2xl font-bold text-blue-400">
                  #{index + 1}
                </div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export default ModerationTab;