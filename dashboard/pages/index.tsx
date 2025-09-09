// dashboard/pages/index.tsx
// Page d'accueil du dashboard avec serveurs filtrés (bot présent)

import { useState, useEffect } from 'react';
import { useSession, signIn, signOut } from 'next-auth/react';
import Link from 'next/link';
import Head from 'next/head';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Bot, 
  RefreshCw,
  LogOut,
  AlertTriangle,
  ExternalLink
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getGuildIconUrl } from '@/lib/utils';

// Interface pour les données d'une guild Discord
interface Guild {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  permissions: string;
  features: string[];
  approximate_member_count?: number;
}

export default function Home() {
  const { data: session, status } = useSession();
  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Charger les guilds automatiquement quand l'utilisateur se connecte
  useEffect(() => {
    if (session?.accessToken) {
      fetchGuilds();
    }
  }, [session?.accessToken]);

  // Fonction pour récupérer les guilds filtrées
  const fetchGuilds = async () => {
    if (!session?.accessToken) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/guilds/filtered-guilds');
      
      if (!response.ok) {
        throw new Error('Erreur lors de la récupération des serveurs');
      }
      
      const data = await response.json();
      setGuilds(data.guilds || []);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour filtrer les guilds par recherche
  const getFilteredGuilds = () => {
    return guilds.filter(guild => 
      guild.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  // Affichage de chargement
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-[#0B0F14] flex items-center justify-center">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-white text-xl flex items-center gap-3"
        >
          <RefreshCw className="w-6 h-6 animate-spin" />
          Chargement...
        </motion.div>
      </div>
    );
  }

  // Si l'utilisateur n'est pas connecté
  if (!session) {
    return (
      <>
        <Head>
          <title>LFNBot Dashboard - Connexion</title>
          <meta name="description" content="Dashboard de gestion pour LFNBot" />
          <link rel="icon" href="/favicon.ico" />
        </Head>
        
        <div className="min-h-screen bg-[#0B0F14] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-[#1A1F2E] p-8 rounded-2xl shadow-2xl text-center max-w-md w-full border border-gray-800"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6"
            >
              <Bot className="w-8 h-8 text-white" />
            </motion.div>
            
            <h1 className="text-3xl font-bold text-white mb-4">LFNBot Dashboard</h1>
            <p className="text-gray-400 mb-8 leading-relaxed">
              Connectez-vous avec Discord pour gérer vos serveurs où LFNBot est présent
            </p>
            
            <Button
              onClick={() => signIn('discord')}
              size="lg"
              className="w-full bg-[#5865F2] hover:bg-[#4752C4] text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 flex items-center justify-center gap-3 group"
            >
              <svg className="w-5 h-5 group-hover:scale-110 transition-transform" viewBox="0 0 24 24" fill="currentColor">
                <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z"/>
              </svg>
              Se connecter avec Discord
            </Button>
          </motion.div>
        </div>
      </>
    );
  }

  const filteredGuilds = getFilteredGuilds();

  return (
    <>
      <Head>
        <title>LFNBot Dashboard - Mes Serveurs</title>
        <meta name="description" content="Gérez vos serveurs Discord avec LFNBot" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="min-h-screen bg-[#0B0F14]">
        {/* Header */}
        <motion.header 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="bg-[#1A1F2E] shadow-2xl border-b border-gray-800 sticky top-0 z-50 backdrop-blur-sm"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
                  <Bot className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white">LFNBot Dashboard</h1>
                  <p className="text-xs text-gray-400">Serveurs avec le bot</p>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3 text-white bg-[#2A2F3E] px-4 py-2 rounded-xl">
                  <img
                    src={session.user?.image || '/default-avatar.png'}
                    alt="Avatar"
                    className="w-8 h-8 rounded-full"
                  />
                  <div className="hidden sm:block">
                    <p className="text-sm font-medium">{session.user?.name}</p>
                    <p className="text-xs text-gray-400">Connecté</p>
                  </div>
                </div>
                
                <Button
                  onClick={() => signOut()}
                  variant="outline"
                  size="sm"
                  className="border-red-600 text-red-400 hover:bg-red-600 hover:text-white transition-all duration-200"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Déconnexion
                </Button>
              </div>
            </div>
          </div>
        </motion.header>

        {/* Contenu principal */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-8"
          >
            <h2 className="text-3xl font-bold text-white mb-2">Vos serveurs avec LFNBot</h2>
            <p className="text-gray-400">
              Seuls les serveurs où vous et LFNBot êtes présents sont affichés
            </p>
          </motion.div>

          {/* Barre de recherche et contrôles */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-8 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between"
          >
            <div className="flex-1 max-w-md">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Rechercher un serveur..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-[#2A2F3E] border-gray-700 text-white placeholder-gray-400 focus:border-indigo-500"
                />
              </div>
            </div>
            
            <Button
              onClick={fetchGuilds}
              disabled={loading}
              variant="outline"
              size="sm"
              className="border-indigo-600 text-indigo-400 hover:bg-indigo-600 hover:text-white"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Actualiser
            </Button>
          </motion.div>

          {/* Affichage des erreurs */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-red-900/50 border border-red-700 text-red-100 px-4 py-3 rounded-xl mb-6 backdrop-blur-sm"
              >
                <strong>Erreur:</strong> {error}
                <Button
                  onClick={() => setError(null)}
                  variant="ghost"
                  size="sm"
                  className="float-right text-red-300 hover:text-white"
                >
                  ×
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Skeletons de chargement */}
          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <Card key={i} className="bg-[#1A1F2E] border-gray-800">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <Skeleton className="w-12 h-12 rounded-2xl bg-gray-700" />
                      <div className="flex-1">
                        <Skeleton className="h-4 w-3/4 mb-2 bg-gray-700" />
                        <Skeleton className="h-3 w-1/2 bg-gray-700" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Message si aucun serveur */}
          {!loading && filteredGuilds.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-16"
            >
              <div className="w-24 h-24 bg-yellow-600/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <AlertTriangle className="w-12 h-12 text-yellow-500" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-4">
                ⚠️ Vous n'avez aucun serveur avec le bot
              </h3>
              <p className="text-gray-400 mb-8 max-w-md mx-auto">
                {searchTerm 
                  ? `Aucun serveur ne correspond à "${searchTerm}"`
                  : "Invitez LFNBot sur vos serveurs Discord pour commencer à les gérer ici."
                }
              </p>
              {!searchTerm && (
                <Button
                  onClick={() => window.open(`https://discord.com/api/oauth2/authorize?client_id=${process.env.NEXT_PUBLIC_CLIENT_ID || '1085642650952155176'}&permissions=8&scope=bot`, '_blank')}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Inviter le bot
                </Button>
              )}
            </motion.div>
          )}

          {/* Grille des serveurs */}
          {!loading && filteredGuilds.length > 0 && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              {filteredGuilds.map((guild, index) => (
                <motion.div
                  key={guild.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Link href={`/guild/${guild.id}`}>
                    <Card className="bg-[#1A1F2E] border-gray-800 hover:border-indigo-500/50 transition-all duration-300 cursor-pointer group hover:shadow-2xl hover:shadow-indigo-500/10">
                      <CardContent className="p-6">
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <img
                              src={getGuildIconUrl(guild.id, guild.icon) || '/default-server.png'}
                              alt={`${guild.name} icon`}
                              className="w-12 h-12 rounded-2xl object-cover group-hover:scale-110 transition-transform duration-300"
                            />
                            {guild.owner && (
                              <div className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-500 rounded-full flex items-center justify-center">
                                <span className="text-xs">👑</span>
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-white truncate group-hover:text-indigo-300 transition-colors">
                              {guild.name}
                            </h3>
                            <p className="text-sm text-gray-400">
                              {guild.approximate_member_count ? 
                                `${guild.approximate_member_count} membres` : 
                                'Serveur privé'
                              }
                            </p>
                          </div>
                          <ExternalLink className="w-4 h-4 text-gray-500 group-hover:text-indigo-400 transition-colors" />
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* Statistiques */}
          {!loading && filteredGuilds.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="mt-12 text-center"
            >
              <p className="text-gray-400">
                {filteredGuilds.length} serveur{filteredGuilds.length !== 1 ? 's' : ''} affiché{filteredGuilds.length !== 1 ? 's' : ''}
                {searchTerm && ` pour "${searchTerm}"`}
              </p>
            </motion.div>
          )}
        </main>
      </div>
    </>
  );
}