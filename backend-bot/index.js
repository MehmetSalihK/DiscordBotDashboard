// backend-bot/index.js
// Bot Discord principal avec support préfixe et slash commands

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client, GatewayIntentBits, Collection, Partials } = require('discord.js');
const mongoose = require('mongoose');
const parametres = require('./parametres/parametres');
const UserXP = require('./models/UserXP');
const LevelReward = require('./models/LevelReward');

// Création du client Discord avec les intents nécessaires
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates
    // GuildMembers intent retiré car il nécessite une vérification Discord
  ],
  partials: [Partials.Channel],
});

// Collections pour stocker les commandes
client.commands = new Collection();
client.slashCommands = new Collection();

// Fonction de connexion à MongoDB
async function connectMongo() {
  try {
    await mongoose.connect(process.env.MONGO_CONNECTION);
    console.log('✅ Connecté à MongoDB');
  } catch (err) {
    console.error('❌ Erreur connexion MongoDB:', err);
    process.exit(1);
  }
}

// Chargement des commandes préfix et slash avec la nouvelle structure
function loadCommands() {
  console.log('🔄 Chargement des commandes...');
  
  // Chargement des commandes préfixe
  loadPrefixCommands();
  
  // Chargement des slash commands
  loadSlashCommands();
  
  console.log(`✅ Chargement terminé: ${client.commands.size} commandes préfixe, ${client.slashCommands.size} slash commands`);
}

// Fonction pour charger les commandes préfixe depuis ./commands/prefix/
function loadPrefixCommands() {
  const prefixPath = path.join(__dirname, 'commands', 'prefix');
  
  if (!fs.existsSync(prefixPath)) {
    console.log('⚠️ Dossier commands/prefix introuvable');
    return;
  }
  
  // Parcourir tous les sous-dossiers (admin, moderateur, fun, utils, etc.)
  const categories = fs.readdirSync(prefixPath, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory())
    .map(dirent => dirent.name);
  
  for (const category of categories) {
    const categoryPath = path.join(prefixPath, category);
    const commandFiles = fs.readdirSync(categoryPath).filter(file => file.endsWith('.js'));
    
    for (const file of commandFiles) {
      try {
        const filePath = path.join(categoryPath, file);
        const command = require(filePath);
        
        if (command.name && command.execute) {
          // Ajouter la catégorie à la commande pour référence
          command.category = category;
          client.commands.set(command.name, command);
          console.log(`🔧 Commande préfixe chargée: ${command.name} (${category})`);
        } else {
          console.warn(`⚠️ Commande préfixe invalide dans ${category}/${file}: manque name ou execute`);
        }
      } catch (error) {
        console.error(`❌ Erreur lors du chargement de ${category}/${file}:`, error);
      }
    }
  }
}

// Fonction pour charger les slash commands depuis ./commands/slashcommands/
function loadSlashCommands() {
  const slashPath = path.join(__dirname, 'commands', 'slashcommands');
  
  if (!fs.existsSync(slashPath)) {
    console.log('⚠️ Dossier commands/slashcommands introuvable');
    return;
  }
  
  // Parcourir tous les sous-dossiers (admin, moderateur, fun, utils, etc.)
  const categories = fs.readdirSync(slashPath, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory())
    .map(dirent => dirent.name);
  
  for (const category of categories) {
    const categoryPath = path.join(slashPath, category);
    const commandFiles = fs.readdirSync(categoryPath).filter(file => file.endsWith('.js'));
    
    for (const file of commandFiles) {
      try {
        const filePath = path.join(categoryPath, file);
        const command = require(filePath);
        
        if (command.data && command.execute) {
          // Ajouter la catégorie à la commande pour référence
          command.category = category;
          client.slashCommands.set(command.data.name, command);
          console.log(`📋 Slash command chargée: ${command.data.name} (${category})`);
        } else {
          console.warn(`⚠️ Slash command invalide dans ${category}/${file}: manque data ou execute`);
        }
      } catch (error) {
        console.error(`❌ Erreur lors du chargement de ${category}/${file}:`, error);
      }
    }
  }
}

// Import du modèle GuildConfig
const GuildConfig = require('./models/GuildConfig');

// Event ready - Bot connecté
client.once('clientReady', () => {
  console.log(`🤖 Bot connecté en tant que ${client.user.tag}`);
  console.log(`📊 Présent sur ${client.guilds.cache.size} serveur(s)`);
  
  // Définir le statut du bot
  client.user.setActivity('Tapez !help pour l\'aide', { type: 'WATCHING' });
});

// Handler pour les messages (commandes préfixe + système XP)
client.on('messageCreate', async (message) => {
  // Ignorer les bots et les messages privés
  if (message.author.bot || !message.guild) return;

  try {
    // Système XP - Gain d'XP par message
    await handleMessageXP(message);

    // Récupérer la configuration du serveur depuis MongoDB
    let guildConf = await GuildConfig.findOne({ guildId: message.guild.id });
    const prefix = (guildConf && guildConf.prefix) || parametres.defaultPrefix;

    // Vérifier si les commandes préfixe sont activées
    if (!parametres.enablePrefixCommands) return;

    // Vérifier si le message commence par le préfixe
    if (!message.content.startsWith(prefix)) return;

    // Parser la commande et les arguments
    const args = message.content.slice(prefix.length).trim().split(/ +/);
    const cmdName = args.shift().toLowerCase();
    
    // Chercher la commande
    const command = client.commands.get(cmdName) || 
                   client.commands.find(cmd => cmd.aliases && cmd.aliases.includes(cmdName));
    
    if (!command) return;

    // Vérifier les permissions si nécessaire
    if (command.permissions) {
      const authorPerms = message.channel.permissionsFor(message.author);
      if (!authorPerms || !authorPerms.has(command.permissions)) {
        return message.reply('❌ Vous n\'avez pas les permissions nécessaires pour cette commande.');
      }
    }

    // Exécuter la commande
    await command.execute({ 
      client, 
      message, 
      args, 
      guildConf,
      prefix 
    });
    
  } catch (error) {
    console.error('❌ Erreur lors de l\'exécution d\'une commande préfixe:', error);
    message.reply('❌ Une erreur est survenue lors de l\'exécution de la commande.');
  }
});

// Handler pour les interactions (slash commands)
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isCommand()) return;
  
  // Vérifier si les interactions sont activées
  if (!parametres.enableInteractions) return;

  const command = client.slashCommands.get(interaction.commandName);
  if (!command) return;

  try {
    // Récupérer la configuration du serveur
    const guildConf = await GuildConfig.findOne({ guildId: interaction.guild.id });
    
    // Exécuter la commande slash
    await command.execute({ 
      client, 
      interaction, 
      guildConf 
    });
    
  } catch (error) {
    console.error('❌ Erreur lors de l\'exécution d\'une slash command:', error);
    
    const errorMessage = '❌ Une erreur est survenue lors de l\'exécution de la commande.';
    
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({ content: errorMessage, ephemeral: true });
    } else {
      await interaction.reply({ content: errorMessage, ephemeral: true });
    }
  }
});

// Event quand le bot rejoint un serveur
client.on('guildCreate', async (guild) => {
  console.log(`📥 Bot ajouté au serveur: ${guild.name} (${guild.id})`);
  
  // Créer une configuration par défaut pour le nouveau serveur
  try {
    await GuildConfig.findOneAndUpdate(
      { guildId: guild.id },
      { 
        guildId: guild.id,
        prefix: parametres.defaultPrefix
      },
      { upsert: true, new: true }
    );
  } catch (error) {
    console.error('❌ Erreur lors de la création de la config serveur:', error);
  }
});

// Event quand le bot quitte un serveur
client.on('guildDelete', (guild) => {
  console.log(`📤 Bot retiré du serveur: ${guild.name} (${guild.id})`);
});

// Event pour gérer les changements d'état vocal (système XP)
client.on('voiceStateUpdate', async (oldState, newState) => {
  try {
    await handleVoiceXP(oldState, newState);
  } catch (error) {
    console.error('❌ Erreur lors du traitement XP vocal:', error);
  }
});

// Fonctions pour le système XP
async function handleMessageXP(message) {
  try {
    const user = await UserXP.getOrCreateUser(message.guild.id, message.author.id);
    
    // Vérifier le cooldown (1 minute par défaut)
    if (!user.canGainXP(1)) return;
    
    // Gain d'XP aléatoire entre 15 et 25
    const xpGain = Math.floor(Math.random() * 11) + 15;
    const result = user.addXP(xpGain);
    
    // Mettre à jour les statistiques
    user.messagesCount += 1;
    user.lastMessageTime = new Date();
    
    await user.save();
    
    // Notifier si l'utilisateur a gagné un niveau
    if (result.leveledUp) {
      // Vérifier et attribuer les récompenses de rôles
      const rewards = await LevelReward.getRewardsForLevel(message.guild.id, result.newLevel);
      const rewardRoles = [];
      
      for (const reward of rewards) {
        try {
          const role = message.guild.roles.cache.get(reward.roleId);
          if (role && !message.member.roles.cache.has(role.id)) {
            await message.member.roles.add(role);
            rewardRoles.push(role.name);
          }
        } catch (error) {
          console.error(`❌ Erreur lors de l'attribution du rôle ${reward.roleName}:`, error);
        }
      }
      
      const embed = {
        color: 0x00ff00,
        title: '🎉 Niveau supérieur !',
        description: `Félicitations ${message.author}, vous avez atteint le **niveau ${result.newLevel}** !`,
        fields: [
          {
            name: '📊 XP Total',
            value: `${result.totalXP} XP`,
            inline: true
          },
          {
            name: '🎯 Prochain niveau',
            value: `${UserXP.getXPForNextLevel(result.newLevel)} XP`,
            inline: true
          }
        ],
        timestamp: new Date(),
        footer: {
          text: 'Système de niveaux',
          icon_url: message.guild.iconURL()
        }
      };
      
      // Ajouter les récompenses obtenues à l'embed
      if (rewardRoles.length > 0) {
        embed.fields.push({
          name: '🏆 Récompenses obtenues',
          value: rewardRoles.map(role => `• ${role}`).join('\n'),
          inline: false
        });
      }
      
      message.channel.send({ embeds: [embed] });
    }
  } catch (error) {
    console.error('❌ Erreur lors du traitement XP message:', error);
  }
}

async function handleVoiceXP(oldState, newState) {
  const userId = newState.id || oldState.id;
  const guildId = newState.guild?.id || oldState.guild?.id;
  
  if (!userId || !guildId) return;
  
  try {
    const user = await UserXP.getOrCreateUser(guildId, userId);
    
    // Utilisateur rejoint un salon vocal
    if (!oldState.channel && newState.channel) {
      user.startVoiceSession();
      await user.save();
    }
    // Utilisateur quitte un salon vocal
    else if (oldState.channel && !newState.channel) {
      const result = user.endVoiceSession();
      
      if (result.xpGained > 0) {
        await user.save();
        
        // Notifier si l'utilisateur a gagné un niveau
        if (result.leveledUp) {
          const member = newState.guild.members.cache.get(userId);
          if (member) {
            try {
              // Vérifier et attribuer les récompenses de rôles
              const rewards = await LevelReward.getRewardsForLevel(newState.guild.id, result.newLevel);
              const rewardRoles = [];
              
              for (const reward of rewards) {
                try {
                  const role = newState.guild.roles.cache.get(reward.roleId);
                  if (role && !member.roles.cache.has(role.id)) {
                    await member.roles.add(role);
                    rewardRoles.push(role.name);
                  }
                } catch (error) {
                  console.error(`❌ Erreur lors de l'attribution du rôle ${reward.roleName}:`, error);
                }
              }
              
              const embed = {
                color: 0x9932cc,
                title: '🎉 Niveau supérieur ! (Vocal)',
                description: `Félicitations ${member}, vous avez atteint le **niveau ${result.newLevel}** grâce à votre temps en vocal !`,
                fields: [
                  {
                    name: '🎤 Temps en vocal',
                    value: `${Math.floor(result.timeSpent)} minutes`,
                    inline: true
                  },
                  {
                    name: '📊 XP gagné',
                    value: `${result.xpGained} XP`,
                    inline: true
                  },
                  {
                    name: '📈 XP Total',
                    value: `${result.totalXP} XP`,
                    inline: true
                  }
                ],
                timestamp: new Date(),
                footer: {
                  text: 'Système de niveaux - Vocal',
                  icon_url: newState.guild.iconURL()
                }
              };
              
              // Ajouter les récompenses obtenues à l'embed
              if (rewardRoles.length > 0) {
                embed.fields.push({
                  name: '🏆 Récompenses obtenues',
                  value: rewardRoles.map(role => `• ${role}`).join('\n'),
                  inline: false
                });
              }
              
              // Envoyer dans un salon général ou le premier salon textuel disponible
              const channel = newState.guild.channels.cache
                .filter(ch => ch.type === 0 && ch.permissionsFor(newState.guild.members.me).has('SendMessages'))
                .first();
              
              if (channel) {
                channel.send({ embeds: [embed] });
              }
            } catch (error) {
              console.error('❌ Erreur lors de l\'envoi du message de niveau vocal:', error);
            }
          }
        }
      }
    }
    // Utilisateur change de salon vocal (sauvegarder la session en cours)
    else if (oldState.channel && newState.channel && oldState.channel.id !== newState.channel.id) {
      const result = user.endVoiceSession();
      if (result.timeSpent > 0) {
        user.startVoiceSession();
        await user.save();
      }
    }
  } catch (error) {
    console.error('❌ Erreur lors du traitement XP vocal:', error);
  }
}

// Gestion des erreurs non capturées
process.on('unhandledRejection', error => {
  console.error('❌ Erreur non gérée:', error);
});

process.on('uncaughtException', error => {
  console.error('❌ Exception non capturée:', error);
  process.exit(1);
});

// Initialisation du bot
async function init() {
  try {
    // Connexion à MongoDB
    await connectMongo();
    
    // Chargement des commandes
    loadCommands();
    
    // Connexion du bot
    await client.login(process.env.BOT_TOKEN);
    
  } catch (error) {
    console.error('❌ Erreur lors de l\'initialisation:', error);
    process.exit(1);
  }
}

// Démarrage du bot
init();