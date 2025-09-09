// backend-bot/deploy-commands.js
// Script pour déployer les slash commands sur Discord

const { REST, Routes } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config();

// Configuration depuis les variables d'environnement
const clientId = process.env.CLIENT_ID;
const token = process.env.BOT_TOKEN;
const guildId = process.env.GUILD_ID; // Optionnel pour les commandes de serveur spécifique

/**
 * Script de déploiement des commandes slash
 * Ce script enregistre toutes les commandes slash auprès de Discord
 */

// Vérification des variables d'environnement
if (!process.env.BOT_TOKEN) {
  console.error('❌ BOT_TOKEN manquant dans le fichier .env');
  process.exit(1);
}

if (!process.env.CLIENT_ID) {
  console.error('❌ CLIENT_ID manquant dans le fichier .env');
  process.exit(1);
}

// Collection des commandes à déployer
const commands = [];

// Chargement des commandes depuis le dossier commands/
const commandsPath = path.join(__dirname, 'commands');
if (fs.existsSync(commandsPath)) {
  const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
  
  console.log('🔍 Chargement des commandes...');
  
  for (const file of commandFiles) {
    try {
      const filePath = path.join(commandsPath, file);
      const command = require(filePath);
      
      // Vérifier si la commande a une configuration slash
      if (command.data) {
        // Si la commande utilise SlashCommandBuilder, convertir en JSON
        if (typeof command.data.toJSON === 'function') {
          commands.push(command.data.toJSON());
        } else {
          commands.push(command.data);
        }
        console.log(`✅ Commande chargée: ${command.data.name}`);
      } else {
        console.log(`⚠️  ${file} n'a pas de configuration slash command`);
      }
    } catch (error) {
      console.error(`❌ Erreur lors du chargement de ${file}:`, error.message);
    }
  }
} else {
  console.warn('⚠️  Dossier commands/ introuvable');
}

console.log(`📊 ${commands.length} slash command(s) à déployer`);

// Configuration du client REST
const rest = new REST({ version: '10' }).setToken(process.env.BOT_TOKEN);

// Fonction de déploiement
async function deployCommands() {
  try {
    console.log('🔄 Déploiement des slash commands en cours...');
    
    if (parametres.registerInteractionsGlobally) {
      // Déploiement global (prend jusqu'à 1h pour se propager)
      console.log('🌍 Déploiement global des commandes...');
      
      await rest.put(
        Routes.applicationCommands(process.env.CLIENT_ID),
        { body: commands }
      );
      
      console.log('✅ Slash commands déployées globalement avec succès!');
      console.log('⏰ Les commandes peuvent prendre jusqu\'à 1 heure pour apparaître partout.');
      
    } else {
      // Déploiement sur une guild spécifique (instantané)
      const guildId = parametres.devGuildId;
      
      if (!guildId) {
        console.error('❌ devGuildId manquant dans parametres.js pour le déploiement guild-only');
        console.log('💡 Définissez DEV_GUILD_ID dans votre .env ou modifiez parametres.js');
        process.exit(1);
      }
      
      console.log(`🏠 Déploiement sur la guild: ${guildId}`);
      
      await rest.put(
        Routes.applicationGuildCommands(process.env.CLIENT_ID, guildId),
        { body: commands }
      );
      
      console.log('✅ Slash commands déployées sur la guild de développement avec succès!');
      console.log('⚡ Les commandes sont disponibles immédiatement sur ce serveur.');
    }
    
    // Afficher la liste des commandes déployées
    if (commands.length > 0) {
      console.log('\n📋 Commandes déployées:');
      commands.forEach(cmd => {
        console.log(`   • /${cmd.name} - ${cmd.description}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Erreur lors du déploiement:', error);
    
    if (error.code === 50001) {
      console.log('💡 Erreur: Bot manque les permissions. Vérifiez que le bot a les permissions "applications.commands".');
    } else if (error.code === 10004) {
      console.log('💡 Erreur: Guild introuvable. Vérifiez l\'ID de la guild dans parametres.js.');
    } else if (error.status === 401) {
      console.log('💡 Erreur: Token invalide. Vérifiez votre BOT_TOKEN dans le .env.');
    }
    
    process.exit(1);
  }
}

// Fonction pour supprimer toutes les commandes
async function clearCommands() {
  try {
    console.log('🗑️  Suppression de toutes les slash commands...');
    
    if (parametres.registerInteractionsGlobally) {
      await rest.put(
        Routes.applicationCommands(process.env.CLIENT_ID),
        { body: [] }
      );
      console.log('✅ Toutes les commandes globales ont été supprimées.');
    } else {
      const guildId = parametres.devGuildId;
      if (guildId) {
        await rest.put(
          Routes.applicationGuildCommands(process.env.CLIENT_ID, guildId),
          { body: [] }
        );
        console.log('✅ Toutes les commandes de la guild ont été supprimées.');
      }
    }
  } catch (error) {
    console.error('❌ Erreur lors de la suppression:', error);
  }
}

// Gestion des arguments de ligne de commande
const args = process.argv.slice(2);

if (args.includes('--clear') || args.includes('-c')) {
  clearCommands();
} else if (args.includes('--help') || args.includes('-h')) {
  console.log(`
📚 Utilisation du script de déploiement:

  node deploy-commands.js          Déploie toutes les slash commands
  node deploy-commands.js --clear  Supprime toutes les slash commands
  node deploy-commands.js --help   Affiche cette aide

⚙️  Configuration:
  • Mode: ${parametres.registerInteractionsGlobally ? 'Global' : 'Guild-only'}
  • Guild ID: ${parametres.devGuildId || 'Non défini'}
  • Commandes trouvées: ${commands.length}
`);
} else {
  deployCommands();
}