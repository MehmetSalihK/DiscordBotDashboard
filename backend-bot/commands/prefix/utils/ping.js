// Commande ping pour afficher la latence du bot
// Compatible avec le système de commandes préfixe

const { EmbedBuilder } = require('discord.js');

// Configuration de la commande
const name = 'ping';
const description = 'Affiche la latence du bot et de l\'API Discord';

/**
 * Exécute la commande ping
 * @param {Object} params - Paramètres de la commande
 * @param {Client} params.client - Le client Discord
 * @param {Message} params.message - Le message qui a déclenché la commande
 * @param {Array} params.args - Les arguments de la commande
 */
async function execute({ client, message, args }) {
    try {
        // Enregistrement du temps de début
        const startTime = Date.now();
        
        // Envoi d'un message temporaire pour calculer la latence
        const tempMessage = await message.reply('🏓 Calcul de la latence...');
        
        // Calcul de la latence du message (temps de réponse)
        const messageLatency = Date.now() - startTime;
        
        // Récupération de la latence de l'API Discord (WebSocket)
        const apiLatency = Math.round(client.ws.ping);
        
        // Détermination de la qualité de la connexion
        const getLatencyStatus = (latency) => {
            if (latency < 100) return { emoji: '🟢', status: 'Excellente', color: 0x00ff00 };
            if (latency < 200) return { emoji: '🟡', status: 'Bonne', color: 0xffff00 };
            if (latency < 300) return { emoji: '🟠', status: 'Moyenne', color: 0xff8000 };
            return { emoji: '🔴', status: 'Mauvaise', color: 0xff0000 };
        };
        
        const messageStatus = getLatencyStatus(messageLatency);
        const apiStatus = getLatencyStatus(apiLatency);
        
        // Calcul de l'uptime du bot
        const uptime = process.uptime();
        const uptimeFormatted = formatUptime(uptime);
        
        // Récupération des informations système
        const memoryUsage = process.memoryUsage();
        const memoryUsedMB = Math.round(memoryUsage.heapUsed / 1024 / 1024);
        const memoryTotalMB = Math.round(memoryUsage.heapTotal / 1024 / 1024);
        
        // Création de l'embed de réponse
        const pingEmbed = new EmbedBuilder()
            .setColor(Math.min(messageStatus.color, apiStatus.color))
            .setTitle('🏓 Informations de latence')
            .setDescription('Voici les informations de performance du bot :')
            .addFields(
                {
                    name: `${messageStatus.emoji} Latence du message`,
                    value: `\`${messageLatency}ms\` - ${messageStatus.status}`,
                    inline: true
                },
                {
                    name: `${apiStatus.emoji} Latence de l'API`,
                    value: `\`${apiLatency}ms\` - ${apiStatus.status}`,
                    inline: true
                },
                {
                    name: '⏱️ Temps de réponse',
                    value: `\`${Date.now() - startTime}ms\``,
                    inline: true
                },
                {
                    name: '🕐 Uptime du bot',
                    value: uptimeFormatted,
                    inline: true
                },
                {
                    name: '💾 Utilisation mémoire',
                    value: `\`${memoryUsedMB}MB / ${memoryTotalMB}MB\``,
                    inline: true
                },
                {
                    name: '📊 Serveurs connectés',
                    value: `\`${client.guilds.cache.size}\``,
                    inline: true
                }
            )
            .setTimestamp()
            .setFooter({
                text: `Demandé par ${message.author.tag}`,
                iconURL: message.author.displayAvatarURL({ dynamic: true })
            });
        
        // Ajout d'informations supplémentaires si demandées
        if (args.includes('--détaillé') || args.includes('--detailed')) {
            pingEmbed.addFields(
                {
                    name: '🔧 Version Node.js',
                    value: `\`${process.version}\``,
                    inline: true
                },
                {
                    name: '📦 Version Discord.js',
                    value: `\`${require('discord.js').version}\``,
                    inline: true
                },
                {
                    name: '🖥️ Plateforme',
                    value: `\`${process.platform}\``,
                    inline: true
                }
            );
        }
        
        // Mise à jour du message temporaire avec l'embed final
        await tempMessage.edit({ 
            content: null, 
            embeds: [pingEmbed] 
        });
        
        // Log dans la console
        console.log(`[PING] Latence demandée par ${message.author.tag} sur ${message.guild.name}: Message=${messageLatency}ms, API=${apiLatency}ms`);
        
    } catch (error) {
        console.error('Erreur lors de l\'exécution de la commande ping:', error);
        await message.reply('❌ Erreur lors de l\'exécution de la commande ping.');
    }
}

/**
 * Formate l'uptime en texte lisible
 * @param {number} seconds - L'uptime en secondes
 * @returns {string} L'uptime formaté
 */
function formatUptime(seconds) {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    const parts = [];
    
    if (days > 0) parts.push(`${days} jour${days > 1 ? 's' : ''}`);
    if (hours > 0) parts.push(`${hours} heure${hours > 1 ? 's' : ''}`);
    if (minutes > 0) parts.push(`${minutes} minute${minutes > 1 ? 's' : ''}`);
    if (secs > 0 || parts.length === 0) parts.push(`${secs} seconde${secs > 1 ? 's' : ''}`);
    
    return parts.join(', ');
}

/**
 * Récupère des statistiques détaillées du bot
 * @param {Client} client - Le client Discord
 * @returns {Object} Les statistiques du bot
 */
function getBotStats(client) {
    const guilds = client.guilds.cache.size;
    const users = client.users.cache.size;
    const channels = client.channels.cache.size;
    const commands = client.commands ? client.commands.size : 0;
    
    return {
        guilds,
        users,
        channels,
        commands
    };
}

/**
 * Teste la connectivité avec Discord
 * @param {Client} client - Le client Discord
 * @returns {Promise<Object>} Résultats du test de connectivité
 */
async function testConnectivity(client) {
    const startTime = Date.now();
    
    try {
        // Test de récupération d'informations utilisateur
        await client.user.fetch();
        const userFetchTime = Date.now() - startTime;
        
        // Test de récupération de la liste des serveurs
        const guildFetchStart = Date.now();
        await client.guilds.fetch();
        const guildFetchTime = Date.now() - guildFetchStart;
        
        return {
            success: true,
            userFetchTime,
            guildFetchTime,
            totalTime: Date.now() - startTime
        };
    } catch (error) {
        return {
            success: false,
            error: error.message,
            totalTime: Date.now() - startTime
        };
    }
}

// Export de la commande selon le format spécifié
module.exports = {
    name,
    description,
    execute,
    formatUptime,
    getBotStats,
    testConnectivity
};