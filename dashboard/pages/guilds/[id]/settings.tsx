// dashboard/pages/guilds/[id]/settings.tsx
// Page des paramètres d'une guild

import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useSession } from 'next-auth/react';
import Head from 'next/head';
import Link from 'next/link';
import { GetServerSideProps } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../api/auth/[...nextauth]';

// Interface pour les paramètres de guild
interface GuildSettings {
  guildId: string;
  prefix: string;
  xpEnabled: boolean;
  xpPerMessage: number;
  xpPerVoiceMinute: number;
  xpCooldown: number;
  levelUpChannel: string | null;
  welcomeEnabled: boolean;
  welcomeChannel: string | null;
  welcomeMessage: string;
  logsEnabled: boolean;
  logsChannel: string | null;
  autoRoleEnabled: boolean;
  autoRole: string | null;
}

// Interface pour les informations de guild Discord
interface GuildInfo {
  id: string;
  name: string;
  icon: string | null;
  channels: Array<{
    id: string;
    name: string;
    type: number;
  }>;
  roles: Array<{
    id: string;
    name: string;
    color: number;
  }>;
}

interface SettingsPageProps {
  guildId: string;
}

export default function GuildSettingsPage({ guildId }: SettingsPageProps) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [settings, setSettings] = useState<GuildSettings | null>(null);
  const [guildInfo, setGuildInfo] = useState<GuildInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Charger les données initiales
  useEffect(() => {
    if (status === 'loading') return;
    if (!session) {
      router.push('/auth/signin');
      return;
    }

    loadData();
  }, [session, status, guildId]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Charger les paramètres
      const settingsResponse = await fetch(`/api/guilds/${guildId}/settings`);
      if (!settingsResponse.ok) {
        throw new Error('Erreur lors du chargement des paramètres');
      }
      const settingsData = await settingsResponse.json();
      setSettings(settingsData);

      // Charger les informations de la guild (canaux, rôles)
      const guildResponse = await fetch(`https://discord.com/api/guilds/${guildId}/channels`, {
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`,
        },
      });
      
      if (guildResponse.ok) {
        const channels = await guildResponse.json();
        
        const rolesResponse = await fetch(`https://discord.com/api/guilds/${guildId}/roles`, {
          headers: {
            'Authorization': `Bearer ${session?.accessToken}`,
          },
        });
        
        const roles = rolesResponse.ok ? await rolesResponse.json() : [];
        
        setGuildInfo({
          id: guildId,
          name: 'Serveur Discord',
          icon: null,
          channels: channels.filter((c: any) => c.type === 0), // Canaux texte seulement
          roles: roles.filter((r: any) => r.name !== '@everyone')
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      const response = await fetch(`/api/guilds/${guildId}/settings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erreur lors de la sauvegarde');
      }

      const updatedSettings = await response.json();
      setSettings(updatedSettings);
      setSuccess('Paramètres sauvegardés avec succès !');
      
      // Effacer le message de succès après 3 secondes
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setSaving(false);
    }
  };

  const updateSetting = (key: keyof GuildSettings, value: any) => {
    if (!settings) return;
    setSettings({ ...settings, [key]: value });
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement des paramètres...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  if (error && !settings) {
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
        <title>Paramètres du serveur - Dashboard Bot</title>
        <meta name="description" content="Configurez les paramètres de votre serveur Discord" />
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
                  Paramètres du serveur
                </h1>
              </div>
              <div className="flex items-center space-x-4">
                <Link
                  href={`/guilds/${guildId}/leaderboard`}
                  className="text-blue-600 hover:text-blue-800"
                >
                  Leaderboard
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
        <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          {/* Messages d'état */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 rounded-md p-4">
              <div className="flex">
                <div className="text-red-400">❌</div>
                <div className="ml-3">
                  <p className="text-red-800">{error}</p>
                </div>
              </div>
            </div>
          )}

          {success && (
            <div className="mb-6 bg-green-50 border border-green-200 rounded-md p-4">
              <div className="flex">
                <div className="text-green-400">✅</div>
                <div className="ml-3">
                  <p className="text-green-800">{success}</p>
                </div>
              </div>
            </div>
          )}

          {settings && (
            <form onSubmit={handleSave} className="space-y-8">
              {/* Paramètres généraux */}
              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  Paramètres généraux
                </h2>
                
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Préfixe des commandes
                    </label>
                    <input
                      type="text"
                      value={settings.prefix}
                      onChange={(e) => updateSetting('prefix', e.target.value)}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      maxLength={5}
                      required
                    />
                    <p className="mt-1 text-sm text-gray-500">
                      Caractère(s) utilisé(s) pour déclencher les commandes (1-5 caractères)
                    </p>
                  </div>
                </div>
              </div>

              {/* Système XP */}
              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  Système d'expérience
                </h2>
                
                <div className="space-y-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={settings.xpEnabled}
                      onChange={(e) => updateSetting('xpEnabled', e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Activer le système d'expérience
                    </label>
                  </div>

                  {settings.xpEnabled && (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          XP par message
                        </label>
                        <input
                          type="number"
                          value={settings.xpPerMessage}
                          onChange={(e) => updateSetting('xpPerMessage', parseInt(e.target.value))}
                          className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                          min={1}
                          max={100}
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          XP par minute vocale
                        </label>
                        <input
                          type="number"
                          value={settings.xpPerVoiceMinute}
                          onChange={(e) => updateSetting('xpPerVoiceMinute', parseInt(e.target.value))}
                          className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                          min={1}
                          max={50}
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Cooldown XP (secondes)
                        </label>
                        <input
                          type="number"
                          value={settings.xpCooldown}
                          onChange={(e) => updateSetting('xpCooldown', parseInt(e.target.value))}
                          className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                          min={10}
                          max={300}
                        />
                      </div>
                    </div>
                  )}

                  {settings.xpEnabled && guildInfo && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Canal des notifications de niveau
                      </label>
                      <select
                        value={settings.levelUpChannel || ''}
                        onChange={(e) => updateSetting('levelUpChannel', e.target.value || null)}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="">Aucun canal sélectionné</option>
                        {guildInfo.channels.map((channel) => (
                          <option key={channel.id} value={channel.id}>
                            #{channel.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {/* Système de bienvenue */}
              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  Messages de bienvenue
                </h2>
                
                <div className="space-y-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={settings.welcomeEnabled}
                      onChange={(e) => updateSetting('welcomeEnabled', e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Activer les messages de bienvenue
                    </label>
                  </div>

                  {settings.welcomeEnabled && guildInfo && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Canal de bienvenue
                        </label>
                        <select
                          value={settings.welcomeChannel || ''}
                          onChange={(e) => updateSetting('welcomeChannel', e.target.value || null)}
                          className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                          required={settings.welcomeEnabled}
                        >
                          <option value="">Sélectionner un canal</option>
                          {guildInfo.channels.map((channel) => (
                            <option key={channel.id} value={channel.id}>
                              #{channel.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Message de bienvenue
                        </label>
                        <textarea
                          value={settings.welcomeMessage}
                          onChange={(e) => updateSetting('welcomeMessage', e.target.value)}
                          className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                          rows={3}
                          placeholder="Bienvenue {user} sur le serveur {server} ! 🎉"
                        />
                        <p className="mt-1 text-sm text-gray-500">
                          Variables disponibles : {'{user}'} (mention), {'{server}'} (nom du serveur)
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Système de logs */}
              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  Logs et modération
                </h2>
                
                <div className="space-y-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={settings.logsEnabled}
                      onChange={(e) => updateSetting('logsEnabled', e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Activer les logs de modération
                    </label>
                  </div>

                  {settings.logsEnabled && guildInfo && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Canal des logs
                      </label>
                      <select
                        value={settings.logsChannel || ''}
                        onChange={(e) => updateSetting('logsChannel', e.target.value || null)}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="">Aucun canal sélectionné</option>
                        {guildInfo.channels.map((channel) => (
                          <option key={channel.id} value={channel.id}>
                            #{channel.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {/* Auto-rôle */}
              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  Attribution automatique de rôle
                </h2>
                
                <div className="space-y-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={settings.autoRoleEnabled}
                      onChange={(e) => updateSetting('autoRoleEnabled', e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Attribuer automatiquement un rôle aux nouveaux membres
                    </label>
                  </div>

                  {settings.autoRoleEnabled && guildInfo && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Rôle à attribuer
                      </label>
                      <select
                        value={settings.autoRole || ''}
                        onChange={(e) => updateSetting('autoRole', e.target.value || null)}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                        required={settings.autoRoleEnabled}
                      >
                        <option value="">Sélectionner un rôle</option>
                        {guildInfo.roles.map((role) => (
                          <option key={role.id} value={role.id}>
                            {role.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {/* Boutons d'action */}
              <div className="flex justify-end space-x-4">
                <button
                  type="button"
                  onClick={loadData}
                  className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  disabled={saving}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                  disabled={saving}
                >
                  {saving ? 'Sauvegarde...' : 'Sauvegarder'}
                </button>
              </div>
            </form>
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