import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Head from 'next/head';
import type { GetServerSideProps } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../api/auth/[...nextauth]';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { 
  ArrowLeft, 
  Bot, 
  BarChart3, 
  Trophy, 
  FileText, 
  Settings, 
  Users,
  Shield,
  Activity,
  Hash,
  Mic,
  Crown,
  Circle,
  Menu,
  X,
  RefreshCw,
  UserPlus,
  Zap,
  Bell,
  ChevronRight,
  Eye,
  Gavel,
  TrendingUp,
  ScrollText,
  Cog
} from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import OverviewTab from '../../components/guild/OverviewTab';
import ModerationTab from '../../components/guild/ModerationTab';
import LevelsTab from '../../components/guild/LevelsTab';
import LogsTab from '../../components/guild/LogsTab';
import SettingsTab from '../../components/guild/SettingsTab';

// Interfaces
interface OverviewData {
  guildId: string;
  name: string;
  icon: string | null;
  members: {
    total: number;
    humans: number;
    bots: number;
    online: number;
    idle: number;
    dnd: number;
    offline: number;
  };
  channels: {
    text: number;
    voice: number;
  };
  roles: number;
  botPresent: boolean;
  botStatus: 'online' | 'offline';
}

interface ModerationAction {
  id: string;
  action: 'ban' | 'kick' | 'mute' | 'unmute';
  targetId: string;
  targetUsername: string;
  moderatorId: string;
  moderatorUsername: string;
  reason: string;
  timestamp: Date;
  duration?: number;
}

interface UserXP {
  userId: string;
  username: string;
  avatar: string;
  xp: number;
  level: number;
  messagesCount: number;
  timeInVocal: number;
  rank: number;
}

interface GuildConfig {
  guildId: string;
  prefix: string;
  options: {
    enablePrefix: boolean;
    enableInteractions: boolean;
    enableContext: boolean;
    registerGlobal: boolean;
  };
  devGuildId?: string;
}

// Query client
const queryClient = new QueryClient();

function GuildPageContent() {
  const { data: session } = useSession();
  const router = useRouter();
  const { id } = router.query;
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // React Query pour les données
  const { data: overviewData, isLoading: overviewLoading, refetch: refetchOverview } = useQuery({
    queryKey: ['guild-overview', id],
    queryFn: async () => {
      const response = await fetch(`/api/guilds/${id}/overview`);
      if (!response.ok) throw new Error('Failed to fetch overview');
      return response.json() as Promise<OverviewData>;
    },
    enabled: !!id,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const { data: moderationData, isLoading: moderationLoading } = useQuery({
    queryKey: ['guild-moderation', id],
    queryFn: async () => {
      const response = await fetch(`/api/guilds/${id}/moderation`);
      if (!response.ok) throw new Error('Failed to fetch moderation data');
      return response.json() as Promise<ModerationAction[]>;
    },
    enabled: !!id && activeTab === 'moderation',
  });

  const { data: levelsData, isLoading: levelsLoading } = useQuery({
    queryKey: ['guild-levels', id],
    queryFn: async () => {
      const response = await fetch(`/api/guilds/${id}/levels?limit=25`);
      if (!response.ok) throw new Error('Failed to fetch levels data');
      return response.json() as Promise<UserXP[]>;
    },
    enabled: !!id && activeTab === 'levels',
  });

  const { data: configData, isLoading: configLoading } = useQuery({
    queryKey: ['guild-config', id],
    queryFn: async () => {
      const response = await fetch(`/api/guilds/${id}/config`);
      if (!response.ok) throw new Error('Failed to fetch config');
      return response.json() as Promise<GuildConfig>;
    },
    enabled: !!id && activeTab === 'settings',
  });

  const tabs = [
    { id: 'overview', label: 'Aperçu', icon: Eye, description: 'Statistiques du serveur' },
    { id: 'moderation', label: 'Modération', icon: Gavel, description: 'Actions de modération' },
    { id: 'levels', label: 'Niveaux', icon: TrendingUp, description: 'Système XP et leaderboard' },
    { id: 'logs', label: 'Logs', icon: ScrollText, description: 'Historique et analytics' },
    { id: 'settings', label: 'Paramètres', icon: Cog, description: 'Configuration du serveur' },
  ];

  if (!session) {
    return (
      <div className="min-h-screen bg-[#0B0F14] flex items-center justify-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-white text-center"
        >
          <Shield className="w-16 h-16 mx-auto mb-4 text-red-400" />
          <h1 className="text-2xl font-bold mb-4">Accès refusé</h1>
          <p className="text-gray-400">Vous devez être connecté pour accéder à cette page.</p>
          <Link href="/auth/signin" className="mt-4 inline-block px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">
            Se connecter
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{overviewData?.name ? `${overviewData.name} - Dashboard` : 'Guild Dashboard'}</title>
        <meta name="description" content="Dashboard de gestion Discord" />
      </Head>

      <div className="min-h-screen bg-[#0B0F14] text-white">
        {/* Header Sticky */}
        <motion.header 
          initial={{ y: -100 }}
          animate={{ y: 0 }}
          className="sticky top-0 z-50 bg-[#0E1217]/95 backdrop-blur-sm border-b border-gray-800"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              {/* Left side */}
              <div className="flex items-center space-x-4">
                <Link href="/" className="flex items-center space-x-2 text-gray-400 hover:text-white transition-colors">
                  <ArrowLeft className="w-5 h-5" />
                  <span>Retour</span>
                </Link>
                
                {overviewData && (
                  <div className="flex items-center space-x-3">
                    {overviewData.icon ? (
                      <img 
                        src={overviewData.icon} 
                        alt={overviewData.name}
                        className="w-10 h-10 rounded-full"
                      />
                    ) : (
                      <div className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center">
                        <Bot className="w-6 h-6 text-gray-400" />
                      </div>
                    )}
                    <div>
                      <h1 className="text-xl font-bold">{overviewData.name}</h1>
                      <div className="flex items-center space-x-4 text-sm text-gray-400">
                        <span className="flex items-center space-x-1">
                          <Users className="w-4 h-4" />
                          <span>{overviewData.members.total} membres</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <Hash className="w-4 h-4" />
                          <span>{overviewData.channels.text + overviewData.channels.voice} salons</span>
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Right side */}
              <div className="flex items-center space-x-4">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => refetchOverview()}
                  className="p-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
                  aria-label="Rafraîchir"
                >
                  <RefreshCw className="w-5 h-5" />
                </motion.button>
                
                <button
                  onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                  className="lg:hidden p-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
                  aria-label="Toggle menu"
                >
                  {sidebarCollapsed ? <Menu className="w-5 h-5" /> : <X className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </div>
        </motion.header>

        <div className="flex">
          {/* Sidebar */}
          <motion.aside 
            initial={{ x: -300 }}
            animate={{ x: sidebarCollapsed ? -300 : 0 }}
            className={`fixed lg:relative lg:translate-x-0 z-40 w-80 h-[calc(100vh-4rem)] bg-[#0E1217] border-r border-gray-800 overflow-y-auto transition-transform duration-300 ease-in-out`}
          >
            <nav className="p-6">
              <div className="space-y-2">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  
                  return (
                    <motion.button
                      key={tab.id}
                      whileHover={{ x: 4 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                        isActive 
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25' 
                          : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <div className="flex-1 text-left">
                        <div className="font-medium">{tab.label}</div>
                        <div className="text-xs opacity-75">{tab.description}</div>
                      </div>
                      {isActive && <ChevronRight className="w-4 h-4" />}
                    </motion.button>
                  );
                })}
              </div>
            </nav>
          </motion.aside>

          {/* Main Content */}
          <main className="flex-1 p-6 lg:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.2 }}
                className="max-w-7xl mx-auto"
              >
                {activeTab === 'overview' && (
                  <OverviewTab data={overviewData} isLoading={overviewLoading} />
                )}
                {activeTab === 'moderation' && (
                  <ModerationTab 
                    data={moderationData} 
                    isLoading={moderationLoading} 
                    onAction={handleModerationAction}
                  />
                )}
                {activeTab === 'levels' && (
                  <LevelsTab 
                    data={levelsData} 
                    isLoading={levelsLoading}
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                  />
                )}
                {activeTab === 'logs' && (
                  <LogsTab 
                    data={logsData} 
                    isLoading={logsLoading}
                  />
                )}
                {activeTab === 'settings' && (
                  <SettingsTab 
                    data={settingsData} 
                    isLoading={settingsLoading}
                    onSave={handleSettingsSave}
                    onReset={handleSettingsReset}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </>
  );
}



// Wrapper avec QueryClient
export default function GuildPage() {
  return (
    <QueryClientProvider client={queryClient}>
      <GuildPageContent />
    </QueryClientProvider>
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
    props: {
      session,
    },
  };
};