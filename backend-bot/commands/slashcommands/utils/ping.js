// Commande slash ping pour afficher la latence du bot
// Compatible avec le système de slash commands

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

// Configuration de la slash command
const data = new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Affiche la latence du bot et de l\'API Discord')
    .addBooleanOption(option =>
        option.setName('détaillé')
            .setDescription('Afficher des informations détaillées')
            .setRequired(false))
    .addBooleanOption(option =>
        option.setName('privé')
            .setDescription('Afficher la réponse uniquement pour vous')
            .setRequired(false))
    .setDMPermission(true);

/**
 * Exécute la slash command ping
 * @param {Object} params - Paramètres de la commande
 * @param {CommandInteraction} params.interaction - L'interaction de la slash command
 */
async function execute({ interaction }) {
    try {
        // Récupération des options
        const detailed = interaction.options.getBoolean('détaillé') || false;
        const ephemeral = interaction.options.getBoolean('privé') || false;
        
        // Enregistrement du temps de début
        const startTime = Date.now();
        
        // Réponse immédiate pour éviter le timeout
        await interaction.deferReply({ ephemeral });
        
        // Calcul de la latence de réponse
        const responseLatency = Date.now() - startTime;
        
        // Récupération de la latence de l'API Discord (WebSocket)
        const apiLatency = Math.round(interaction.client.ws.ping);
        
        // Détermination de la qualité de la connexion
        const getLatencyStatus = (latency) => {
            if (latency < 100) return { emoji: '🟢', status: 'Excellente', color: 0x00ff00 };
            if (latency < 200) return { emoji: '🟡', status: 'Bonne', color: 0xffff00 };
            if (latency < 300) return { emoji: '🟠', status: 'Moyenne', color: 0xff8000 };
            return { emoji: '🔴', status: 'Mauvaise', color: 0xff0000 };
        };
        
        const responseStatus = getLatencyStatus(responseLatency);
        const apiStatus = getLatencyStatus(apiLatency);
        
        // Calcul de l'uptime du bot
        const uptime = process.uptime();
        const uptimeFormatted = formatUptime(uptime);
        
        // Récupération des informations système
        const memoryUsage = process.memoryUsage();
        const memoryUsedMB = Math.round(memoryUsage.heapUsed / 1024 / 1024);
        const memoryTotalMB = Math.round(memoryUsage.heapTotal / 1024 / 1024);
        
        // Calcul du temps total de traitement
        const totalProcessingTime = Date.now() - startTime;
        
        // Création de l'embed de réponse
        const pingEmbed = new EmbedBuilder()
            .setColor(Math.min(responseStatus.color, apiStatus.color))
            .setTitle('🏓 Informations de latence')
            .setDescription('Voici les informations de performance du bot :')
            .addFields(
                {
                    name: `${responseStatus.emoji} Latence de réponse`,
                    value: `\`${responseLatency}ms\` - ${responseStatus.status}`,
                    inline: true
                },
                {
                    name: `${apiStatus.emoji} Latence de l'API`,
                    value: `\`${apiLatency}ms\` - ${apiStatus.status}`,
                    inline: true
                },
                {
                    name: '⏱️ Temps de traitement',
                    value: `\`${totalProcessingTime}ms\``,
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
                    value: `\`${interaction.client.guilds.cache.size}\``,
                    inline: true
                }
            )
            .setTimestamp()
            .setFooter({
                text: `Demandé par ${interaction.user.tag}`,
                iconURL: interaction.user.displayAvatarURL({ dynamic: true })
            });
        
        // Ajout d'informations détaillées si demandées
        if (detailed) {
            const botStats = getBotStats(interaction.client);
            const connectivityTest = await testConnectivity(interaction.client);
            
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
                },
                {
                    name: '👥 Utilisateurs en cache',
                    value: `\`${botStats.users}\``,
                    inline: true
                },
                {
                    name: '📺 Canaux en cache',
                    value: `\`${botStats.channels}\``,
                    inline: true
                },
                {
                    name: '🔗 Test de connectivité',
                    value: connectivityTest.success 
                        ? `✅ Réussi (${connectivityTest.totalTime}ms)`
                        : `❌ Échec: ${connectivityTest.error}`,
                    inline: true
                }
            );
            
            // Ajout d'informations sur les performances
            const performanceInfo = getPerformanceInfo();
            if (performanceInfo) {
                pingEmbed.addFields({
                    name: '⚡ Performances',
                    value: performanceInfo,
                    inline: false
                });
            }
        }
        
        // Envoi de la réponse finale
        await interaction.editReply({ embeds: [pingEmbed] });
        
        // Log dans la console
        console.log(`[PING] Latence demandée par ${interaction.user.tag} ${interaction.guild ? `sur ${interaction.guild.name}` : 'en MP'}: Réponse=${responseLatency}ms, API=${apiLatency}ms, Détaillé=${detailed}`);
        
    } catch (error) {
        console.error('Erreur lors de l\'exécution de la slash command ping:', error);
        
        const errorMessage = '❌ Erreur lors de l\'exécution de la commande ping.';
        
        if (interaction.deferred) {
            await interaction.editReply({ content: errorMessage });
        } else {
            await interaction.reply({ content: errorMessage, ephemeral: true });
        }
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

/**
 * Récupère des informations sur les performances du processus
 * @returns {string|null} Informations formatées sur les performances
 */
function getPerformanceInfo() {
    try {
        const memUsage = process.memoryUsage();
        const cpuUsage = process.cpuUsage();
        
        const rss = Math.round(memUsage.rss / 1024 / 1024);
        const heapUsed = Math.round(memUsage.heapUsed / 1024 / 1024);
        const heapTotal = Math.round(memUsage.heapTotal / 1024 / 1024);
        const external = Math.round(memUsage.external / 1024 / 1024);
        
        return [
            `**Mémoire RSS:** ${rss}MB`,
            `**Heap utilisé:** ${heapUsed}MB/${heapTotal}MB`,
            `**Mémoire externe:** ${external}MB`,
            `**Temps CPU utilisateur:** ${Math.round(cpuUsage.user / 1000)}ms`,
            `**Temps CPU système:** ${Math.round(cpuUsage.system / 1000)}ms`
        ].join('\n');
    } catch (error) {
        console.error('Erreur lors de la récupération des informations de performance:', error);
        return null;
    }
}

/**
 * Effectue un benchmark rapide des performances
 * @returns {Promise<Object>} Résultats du benchmark
 */
async function performBenchmark() {
    const iterations = 10000;
    const startTime = process.hrtime.bigint();
    
    // Test de calcul simple
    for (let i = 0; i < iterations; i++) {
        Math.sqrt(i * Math.PI);
    }
    
    const endTime = process.hrtime.bigint();
    const duration = Number(endTime - startTime) / 1000000; // Conversion en millisecondes
    
    return {
        iterations,
        duration,
        operationsPerSecond: Math.round((iterations / duration) * 1000)
    };
}

// Export de la slash command selon le format spécifié
module.exports = {
    data,
    execute,
    formatUptime,
    getBotStats,
    testConnectivity,
    getPerformanceInfo,
    performBenchmark
};