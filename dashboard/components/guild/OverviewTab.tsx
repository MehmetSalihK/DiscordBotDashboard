import React from 'react';
import { motion } from 'framer-motion';
import { 
  Users, 
  MessageSquare, 
  Mic, 
  TrendingUp, 
  Activity,
  Clock,
  UserPlus,
  UserMinus,
  Shield,
  Bot
} from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

interface OverviewData {
  memberCount: number;
  onlineCount: number;
  idleCount: number;
  dndCount: number;
  offlineCount: number;
  botCount: number;
  humanCount: number;
  channelCount: number;
  roleCount: number;
  boostLevel: number;
  boostCount: number;
  createdAt: string;
  verificationLevel: number;
  features: string[];
}

interface OverviewTabProps {
  data: OverviewData;
  isLoading: boolean;
}

const COLORS = {
  online: '#43B581',
  idle: '#FAA61A',
  dnd: '#F04747',
  offline: '#747F8D'
};

const CHART_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#F97316'];

const OverviewTab: React.FC<OverviewTabProps> = ({ data, isLoading }) => {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const statusData = [
    { name: 'En ligne', value: data?.onlineCount || 0, color: COLORS.online },
    { name: 'Absent', value: data?.idleCount || 0, color: COLORS.idle },
    { name: 'Ne pas déranger', value: data?.dndCount || 0, color: COLORS.dnd },
    { name: 'Hors ligne', value: data?.offlineCount || 0, color: COLORS.offline }
  ];

  const memberTypeData = [
    { name: 'Humains', value: data?.humanCount || 0, color: '#5865F2' },
    { name: 'Bots', value: data?.botCount || 0, color: '#99AAB5' }
  ];

  // Données simulées pour les graphiques d'activité
  const activityData = [
    { name: 'Lun', messages: 1200, voice: 450 },
    { name: 'Mar', messages: 1900, voice: 380 },
    { name: 'Mer', messages: 800, voice: 520 },
    { name: 'Jeu', messages: 1600, voice: 290 },
    { name: 'Ven', messages: 2100, voice: 610 },
    { name: 'Sam', messages: 1800, voice: 720 },
    { name: 'Dim', messages: 1400, voice: 580 }
  ];

  const joinLeaveData = [
    { name: 'Jan', joins: 45, leaves: 12 },
    { name: 'Fév', joins: 52, leaves: 18 },
    { name: 'Mar', joins: 38, leaves: 15 },
    { name: 'Avr', joins: 61, leaves: 22 },
    { name: 'Mai', joins: 49, leaves: 19 },
    { name: 'Jun', joins: 55, leaves: 16 }
  ];

  const KPICard = ({ icon: Icon, title, value, subtitle, color = 'blue' }: {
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
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard
          icon={Users}
          title="Membres totaux"
          value={data?.memberCount?.toLocaleString() || '0'}
          subtitle={`${data?.humanCount || 0} humains, ${data?.botCount || 0} bots`}
          color="blue"
        />
        <KPICard
          icon={Activity}
          title="Membres en ligne"
          value={data?.onlineCount || 0}
          subtitle={`${Math.round(((data?.onlineCount || 0) / (data?.memberCount || 1)) * 100)}% du serveur`}
          color="green"
        />
        <KPICard
          icon={MessageSquare}
          title="Salons"
          value={data?.channelCount || 0}
          subtitle="Salons texte et vocaux"
          color="purple"
        />
        <KPICard
          icon={Shield}
          title="Niveau Boost"
          value={`Niveau ${data?.boostLevel || 0}`}
          subtitle={`${data?.boostCount || 0} boosts`}
          color="pink"
        />
      </div>

      {/* Graphiques principaux */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Statut des membres */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-gray-800 rounded-lg p-6 border border-gray-700"
        >
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
            <Users className="h-5 w-5 mr-2 text-blue-400" />
            Statut des membres
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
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
            {statusData.map((item, index) => (
              <div key={index} className="flex items-center">
                <div
                  className="w-3 h-3 rounded-full mr-2"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-sm text-gray-300">
                  {item.name}: {item.value}
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Types de membres */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-gray-800 rounded-lg p-6 border border-gray-700"
        >
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
            <Bot className="h-5 w-5 mr-2 text-purple-400" />
            Répartition des membres
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={memberTypeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {memberTypeData.map((entry, index) => (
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
          <div className="grid grid-cols-1 gap-2 mt-4">
            {memberTypeData.map((item, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center">
                  <div
                    className="w-3 h-3 rounded-full mr-2"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm text-gray-300">{item.name}</span>
                </div>
                <span className="text-sm font-medium text-white">{item.value}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Activité hebdomadaire */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-800 rounded-lg p-6 border border-gray-700"
      >
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
          <TrendingUp className="h-5 w-5 mr-2 text-green-400" />
          Activité de la semaine
        </h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={activityData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="name" stroke="#9CA3AF" />
              <YAxis stroke="#9CA3AF" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#F9FAFB'
                }}
              />
              <Bar dataKey="messages" fill="#3B82F6" name="Messages" />
              <Bar dataKey="voice" fill="#10B981" name="Minutes vocales" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Évolution des membres */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-800 rounded-lg p-6 border border-gray-700"
      >
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
          <UserPlus className="h-5 w-5 mr-2 text-blue-400" />
          Évolution des membres (6 derniers mois)
        </h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={joinLeaveData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="name" stroke="#9CA3AF" />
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
                dataKey="joins" 
                stroke="#10B981" 
                strokeWidth={3}
                name="Arrivées"
                dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
              />
              <Line 
                type="monotone" 
                dataKey="leaves" 
                stroke="#EF4444" 
                strokeWidth={3}
                name="Départs"
                dot={{ fill: '#EF4444', strokeWidth: 2, r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Informations du serveur */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-800 rounded-lg p-6 border border-gray-700"
      >
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
          <Shield className="h-5 w-5 mr-2 text-yellow-400" />
          Informations du serveur
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="bg-gray-700 rounded-lg p-4">
            <p className="text-gray-400 text-sm">Créé le</p>
            <p className="text-white font-medium">
              {data?.createdAt ? new Date(data.createdAt).toLocaleDateString('fr-FR', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              }) : 'Non disponible'}
            </p>
          </div>
          <div className="bg-gray-700 rounded-lg p-4">
            <p className="text-gray-400 text-sm">Niveau de vérification</p>
            <p className="text-white font-medium">
              {['Aucun', 'Faible', 'Moyen', 'Élevé', 'Maximum'][data?.verificationLevel || 0]}
            </p>
          </div>
          <div className="bg-gray-700 rounded-lg p-4">
            <p className="text-gray-400 text-sm">Fonctionnalités</p>
            <p className="text-white font-medium">
              {data?.features?.length || 0} fonctionnalités actives
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default OverviewTab;