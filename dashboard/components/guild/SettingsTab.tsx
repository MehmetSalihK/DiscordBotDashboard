import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Settings, 
  Save, 
  RotateCcw, 
  Shield, 
  MessageSquare, 
  Users, 
  Bell, 
  Eye, 
  Zap, 
  Hash, 
  Volume2, 
  Globe, 
  Lock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info
} from 'lucide-react';

interface GuildSettings {
  general: {
    prefix: string;
    language: string;
    timezone: string;
    defaultRole?: string;
  };
  features: {
    moderation: boolean;
    leveling: boolean;
    music: boolean;
    automod: boolean;
    welcomeMessages: boolean;
    logging: boolean;
  };
  moderation: {
    autoKick: boolean;
    autoBan: boolean;
    muteRole?: string;
    maxWarnings: number;
    antiSpam: boolean;
    antiRaid: boolean;
  };
  leveling: {
    enabled: boolean;
    xpPerMessage: number;
    xpCooldown: number;
    levelUpChannel?: string;
    levelUpMessage: string;
    ignoredChannels: string[];
  };
  welcome: {
    enabled: boolean;
    channel?: string;
    message: string;
    embedColor: string;
    mentionUser: boolean;
  };
  logging: {
    enabled: boolean;
    channel?: string;
    events: {
      messageDelete: boolean;
      messageEdit: boolean;
      memberJoin: boolean;
      memberLeave: boolean;
      roleChanges: boolean;
      channelChanges: boolean;
    };
  };
  automod: {
    enabled: boolean;
    filterProfanity: boolean;
    filterSpam: boolean;
    filterInvites: boolean;
    filterCaps: boolean;
    maxMentions: number;
    action: 'warn' | 'mute' | 'kick' | 'ban';
  };
}

interface SettingsTabProps {
  data: GuildSettings;
  isLoading: boolean;
  onSave: (settings: GuildSettings) => Promise<void>;
  onReset: () => void;
}

const SettingsTab: React.FC<SettingsTabProps> = ({ data, isLoading, onSave, onReset }) => {
  const [settings, setSettings] = useState<GuildSettings>(data);
  const [activeSection, setActiveSection] = useState('general');
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(settings);
      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (error) {
      setSaveStatus('error');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setSettings(data);
    onReset();
  };

  const updateSettings = (section: keyof GuildSettings, key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value
      }
    }));
  };

  const updateNestedSettings = (section: keyof GuildSettings, subsection: string, key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [subsection]: {
          ...(prev[section] as any)[subsection],
          [key]: value
        }
      }
    }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  const sections = [
    { id: 'general', label: 'Général', icon: Settings },
    { id: 'features', label: 'Fonctionnalités', icon: Zap },
    { id: 'moderation', label: 'Modération', icon: Shield },
    { id: 'leveling', label: 'Système de niveaux', icon: Users },
    { id: 'welcome', label: 'Messages de bienvenue', icon: Bell },
    { id: 'logging', label: 'Logs', icon: Eye },
    { id: 'automod', label: 'Auto-modération', icon: Lock }
  ];

  const InputField = ({ label, value, onChange, type = 'text', placeholder = '', disabled = false }: {
    label: string;
    value: string | number;
    onChange: (value: string | number) => void;
    type?: string;
    placeholder?: string;
    disabled?: boolean;
  }) => (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-300">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(type === 'number' ? Number(e.target.value) : e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
      />
    </div>
  );

  const ToggleField = ({ label, description, value, onChange, disabled = false }: {
    label: string;
    description?: string;
    value: boolean;
    onChange: (value: boolean) => void;
    disabled?: boolean;
  }) => (
    <div className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
      <div>
        <h4 className="text-white font-medium">{label}</h4>
        {description && <p className="text-gray-400 text-sm mt-1">{description}</p>}
      </div>
      <button
        onClick={() => !disabled && onChange(!value)}
        disabled={disabled}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-800 disabled:opacity-50 disabled:cursor-not-allowed ${
          value ? 'bg-purple-600' : 'bg-gray-600'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            value ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );

  const SelectField = ({ label, value, onChange, options, disabled = false }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: { value: string; label: string }[];
    disabled?: boolean;
  }) => (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-300">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {options.map(option => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );

  const renderSection = () => {
    switch (activeSection) {
      case 'general':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <InputField
                label="Préfixe des commandes"
                value={settings.general.prefix}
                onChange={(value) => updateSettings('general', 'prefix', value)}
                placeholder="!"
              />
              <SelectField
                label="Langue"
                value={settings.general.language}
                onChange={(value) => updateSettings('general', 'language', value)}
                options={[
                  { value: 'fr', label: 'Français' },
                  { value: 'en', label: 'English' },
                  { value: 'es', label: 'Español' },
                  { value: 'de', label: 'Deutsch' }
                ]}
              />
              <SelectField
                label="Fuseau horaire"
                value={settings.general.timezone}
                onChange={(value) => updateSettings('general', 'timezone', value)}
                options={[
                  { value: 'Europe/Paris', label: 'Europe/Paris (CET)' },
                  { value: 'America/New_York', label: 'America/New_York (EST)' },
                  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (JST)' },
                  { value: 'UTC', label: 'UTC' }
                ]}
              />
            </div>
          </div>
        );

      case 'features':
        return (
          <div className="space-y-4">
            <ToggleField
              label="Système de modération"
              description="Active les commandes de modération (kick, ban, mute, etc.)"
              value={settings.features.moderation}
              onChange={(value) => updateSettings('features', 'moderation', value)}
            />
            <ToggleField
              label="Système de niveaux"
              description="Active le système XP et de niveaux pour les membres"
              value={settings.features.leveling}
              onChange={(value) => updateSettings('features', 'leveling', value)}
            />
            <ToggleField
              label="Musique"
              description="Active les commandes de musique"
              value={settings.features.music}
              onChange={(value) => updateSettings('features', 'music', value)}
            />
            <ToggleField
              label="Auto-modération"
              description="Active la modération automatique des messages"
              value={settings.features.automod}
              onChange={(value) => updateSettings('features', 'automod', value)}
            />
            <ToggleField
              label="Messages de bienvenue"
              description="Envoie un message lors de l'arrivée de nouveaux membres"
              value={settings.features.welcomeMessages}
              onChange={(value) => updateSettings('features', 'welcomeMessages', value)}
            />
            <ToggleField
              label="Système de logs"
              description="Enregistre les événements du serveur"
              value={settings.features.logging}
              onChange={(value) => updateSettings('features', 'logging', value)}
            />
          </div>
        );

      case 'moderation':
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              <ToggleField
                label="Kick automatique"
                description="Kick automatiquement après un certain nombre d'avertissements"
                value={settings.moderation.autoKick}
                onChange={(value) => updateSettings('moderation', 'autoKick', value)}
                disabled={!settings.features.moderation}
              />
              <ToggleField
                label="Ban automatique"
                description="Ban automatiquement les utilisateurs problématiques"
                value={settings.moderation.autoBan}
                onChange={(value) => updateSettings('moderation', 'autoBan', value)}
                disabled={!settings.features.moderation}
              />
              <ToggleField
                label="Anti-spam"
                description="Détecte et supprime automatiquement le spam"
                value={settings.moderation.antiSpam}
                onChange={(value) => updateSettings('moderation', 'antiSpam', value)}
                disabled={!settings.features.moderation}
              />
              <ToggleField
                label="Anti-raid"
                description="Protection contre les raids de serveur"
                value={settings.moderation.antiRaid}
                onChange={(value) => updateSettings('moderation', 'antiRaid', value)}
                disabled={!settings.features.moderation}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <InputField
                label="Nombre max d'avertissements"
                value={settings.moderation.maxWarnings}
                onChange={(value) => updateSettings('moderation', 'maxWarnings', value)}
                type="number"
                disabled={!settings.features.moderation}
              />
            </div>
          </div>
        );

      case 'leveling':
        return (
          <div className="space-y-6">
            <ToggleField
              label="Système de niveaux activé"
              description="Active le gain d'XP et les niveaux"
              value={settings.leveling.enabled}
              onChange={(value) => updateSettings('leveling', 'enabled', value)}
              disabled={!settings.features.leveling}
            />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <InputField
                label="XP par message"
                value={settings.leveling.xpPerMessage}
                onChange={(value) => updateSettings('leveling', 'xpPerMessage', value)}
                type="number"
                disabled={!settings.features.leveling || !settings.leveling.enabled}
              />
              <InputField
                label="Cooldown XP (secondes)"
                value={settings.leveling.xpCooldown}
                onChange={(value) => updateSettings('leveling', 'xpCooldown', value)}
                type="number"
                disabled={!settings.features.leveling || !settings.leveling.enabled}
              />
            </div>
            
            <InputField
              label="Message de montée de niveau"
              value={settings.leveling.levelUpMessage}
              onChange={(value) => updateSettings('leveling', 'levelUpMessage', value)}
              placeholder="Félicitations {user}, tu as atteint le niveau {level} !"
              disabled={!settings.features.leveling || !settings.leveling.enabled}
            />
          </div>
        );

      case 'welcome':
        return (
          <div className="space-y-6">
            <ToggleField
              label="Messages de bienvenue activés"
              description="Envoie un message lors de l'arrivée de nouveaux membres"
              value={settings.welcome.enabled}
              onChange={(value) => updateSettings('welcome', 'enabled', value)}
              disabled={!settings.features.welcomeMessages}
            />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <InputField
                label="Couleur de l'embed (hex)"
                value={settings.welcome.embedColor}
                onChange={(value) => updateSettings('welcome', 'embedColor', value)}
                placeholder="#7C3AED"
                disabled={!settings.features.welcomeMessages || !settings.welcome.enabled}
              />
            </div>
            
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-300">Message de bienvenue</label>
              <textarea
                value={settings.welcome.message}
                onChange={(e) => updateSettings('welcome', 'message', e.target.value)}
                placeholder="Bienvenue {user} sur {server} ! Nous sommes maintenant {memberCount} membres."
                disabled={!settings.features.welcomeMessages || !settings.welcome.enabled}
                rows={4}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>
            
            <ToggleField
              label="Mentionner l'utilisateur"
              description="Mentionne le nouvel utilisateur dans le message"
              value={settings.welcome.mentionUser}
              onChange={(value) => updateSettings('welcome', 'mentionUser', value)}
              disabled={!settings.features.welcomeMessages || !settings.welcome.enabled}
            />
          </div>
        );

      case 'logging':
        return (
          <div className="space-y-6">
            <ToggleField
              label="Système de logs activé"
              description="Enregistre les événements du serveur"
              value={settings.logging.enabled}
              onChange={(value) => updateSettings('logging', 'enabled', value)}
              disabled={!settings.features.logging}
            />
            
            <div className="space-y-4">
              <h4 className="text-lg font-semibold text-white">Événements à enregistrer</h4>
              <ToggleField
                label="Suppression de messages"
                value={settings.logging.events.messageDelete}
                onChange={(value) => updateNestedSettings('logging', 'events', 'messageDelete', value)}
                disabled={!settings.features.logging || !settings.logging.enabled}
              />
              <ToggleField
                label="Modification de messages"
                value={settings.logging.events.messageEdit}
                onChange={(value) => updateNestedSettings('logging', 'events', 'messageEdit', value)}
                disabled={!settings.features.logging || !settings.logging.enabled}
              />
              <ToggleField
                label="Arrivée de membres"
                value={settings.logging.events.memberJoin}
                onChange={(value) => updateNestedSettings('logging', 'events', 'memberJoin', value)}
                disabled={!settings.features.logging || !settings.logging.enabled}
              />
              <ToggleField
                label="Départ de membres"
                value={settings.logging.events.memberLeave}
                onChange={(value) => updateNestedSettings('logging', 'events', 'memberLeave', value)}
                disabled={!settings.features.logging || !settings.logging.enabled}
              />
              <ToggleField
                label="Changements de rôles"
                value={settings.logging.events.roleChanges}
                onChange={(value) => updateNestedSettings('logging', 'events', 'roleChanges', value)}
                disabled={!settings.features.logging || !settings.logging.enabled}
              />
              <ToggleField
                label="Changements de channels"
                value={settings.logging.events.channelChanges}
                onChange={(value) => updateNestedSettings('logging', 'events', 'channelChanges', value)}
                disabled={!settings.features.logging || !settings.logging.enabled}
              />
            </div>
          </div>
        );

      case 'automod':
        return (
          <div className="space-y-6">
            <ToggleField
              label="Auto-modération activée"
              description="Active la modération automatique des messages"
              value={settings.automod.enabled}
              onChange={(value) => updateSettings('automod', 'enabled', value)}
              disabled={!settings.features.automod}
            />
            
            <div className="space-y-4">
              <ToggleField
                label="Filtrer la vulgarité"
                description="Supprime automatiquement les messages contenant de la vulgarité"
                value={settings.automod.filterProfanity}
                onChange={(value) => updateSettings('automod', 'filterProfanity', value)}
                disabled={!settings.features.automod || !settings.automod.enabled}
              />
              <ToggleField
                label="Filtrer le spam"
                description="Détecte et supprime les messages de spam"
                value={settings.automod.filterSpam}
                onChange={(value) => updateSettings('automod', 'filterSpam', value)}
                disabled={!settings.features.automod || !settings.automod.enabled}
              />
              <ToggleField
                label="Filtrer les invitations"
                description="Supprime les liens d'invitation Discord"
                value={settings.automod.filterInvites}
                onChange={(value) => updateSettings('automod', 'filterInvites', value)}
                disabled={!settings.features.automod || !settings.automod.enabled}
              />
              <ToggleField
                label="Filtrer les majuscules"
                description="Modère les messages en majuscules excessives"
                value={settings.automod.filterCaps}
                onChange={(value) => updateSettings('automod', 'filterCaps', value)}
                disabled={!settings.features.automod || !settings.automod.enabled}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <InputField
                label="Mentions maximum"
                value={settings.automod.maxMentions}
                onChange={(value) => updateSettings('automod', 'maxMentions', value)}
                type="number"
                disabled={!settings.features.automod || !settings.automod.enabled}
              />
              <SelectField
                label="Action par défaut"
                value={settings.automod.action}
                onChange={(value) => updateSettings('automod', 'action', value)}
                options={[
                  { value: 'warn', label: 'Avertissement' },
                  { value: 'mute', label: 'Mute temporaire' },
                  { value: 'kick', label: 'Kick' },
                  { value: 'ban', label: 'Ban' }
                ]}
                disabled={!settings.features.automod || !settings.automod.enabled}
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      {/* Sidebar */}
      <div className="lg:w-64 space-y-2">
        {sections.map(section => {
          const Icon = section.icon;
          return (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              className={`w-full flex items-center px-4 py-3 rounded-lg text-left transition-colors ${
                activeSection === section.id
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
              }`}
            >
              <Icon className="h-5 w-5 mr-3" />
              {section.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="flex-1">
        <motion.div
          key={activeSection}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-gray-800 rounded-lg p-6 border border-gray-700"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-white">
              {sections.find(s => s.id === activeSection)?.label}
            </h3>
            
            <div className="flex items-center space-x-3">
              {saveStatus === 'success' && (
                <div className="flex items-center text-green-400">
                  <CheckCircle className="h-5 w-5 mr-2" />
                  Sauvegardé
                </div>
              )}
              {saveStatus === 'error' && (
                <div className="flex items-center text-red-400">
                  <XCircle className="h-5 w-5 mr-2" />
                  Erreur
                </div>
              )}
              
              <button
                onClick={handleReset}
                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors flex items-center"
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Réinitialiser
              </button>
              
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="h-4 w-4 mr-2" />
                {isSaving ? 'Sauvegarde...' : 'Sauvegarder'}
              </button>
            </div>
          </div>
          
          {renderSection()}
        </motion.div>
      </div>
    </div>
  );
};

export default SettingsTab;