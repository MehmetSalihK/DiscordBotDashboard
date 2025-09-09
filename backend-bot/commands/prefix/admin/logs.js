// commands/prefix/admin/logs.js
// Commande pour afficher les statistiques complètes du serveur

const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const UserXP = require('../../../models/UserXP');
const ModerationLog = require('../../../models/ModerationLog');

module.exports = {
    name: 'logs',
    description: 'Affiche les statistiques complètes du serveur',
    usage: 'logs',
    permissions: [PermissionFlagsBits.Administrator],
    category: 'Administration',
    aliases: ['stats', 'statistiques'],

    /**
     * Exécution de la commande logs (commande préfixe)
     * @param {Object} param0 - Paramètres de la commande
     * @param {Message} param0.message - Le message de la commande
     * @param {Array} param0.args - Les arguments de la commande
     * @param {Client} param0.client - Le client Discord
     */
    async execute({ message, args, client }) {
        try {
            // Vérifier les permissions
            if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
                return message.reply('❌ Vous devez être administrateur pour utiliser cette commande.');
            }

            // Créer l'embed de chargement
            const loadingEmbed = new EmbedBuilder()
                .setColor('#ffa500')
                .setTitle('📊 Chargement des statistiques...')
                .setDescription('Veuillez patienter pendant la collecte des données.')
                .setTimestamp();

            const loadingMessage = await message.reply({ embeds: [loadingEmbed] });

            // Récupérer les données du serveur
            const guild = message.guild;
            const guildId = guild.id;

            // 1. Statistiques des membres par statut
            const members = await guild.members.fetch();
            const memberStats = {
                online: members.filter(member => member.presence?.status === 'online').size,
                idle: members.filter(member => member.presence?.status === 'idle').size,
                dnd: members.filter(member => member.presence?.status === 'dnd').size,
                offline: members.filter(member => !member.presence || member.presence.status === 'offline').size,
                total: members.size,
                bots: members.filter(member => member.user.bot).size,
                humans: members.filter(member => !member.user.bot).size
            };

            // 2. Statistiques XP et messages
            const userXPData = await UserXP.find({ guildId }).sort({ xp: -1 }).limit(10);
            const totalMessages = await UserXP.aggregate([
                { $match: { guildId } },
                { $group: { _id: null, total: { $sum: '$messagesCount' } } }
            ]);

            const totalMessagesCount = totalMessages.length > 0 ? totalMessages[0].total : 0;

            // 3. Statistiques temps vocal
            const totalVoiceTime = await UserXP.aggregate([
                { $match: { guildId } },
                { $group: { _id: null, total: { $sum: '$timeInVocal' } } }
            ]);

            const totalVoiceMinutes = totalVoiceTime.length > 0 ? totalVoiceTime[0].total : 0;
            const totalVoiceHours = Math.floor(totalVoiceMinutes / 60);
            const remainingMinutes = totalVoiceMinutes % 60;

            // 4. Top utilisateurs par messages
            const topMessageUsers = await UserXP.find({ guildId })
                .sort({ messagesCount: -1 })
                .limit(5);

            // 5. Top utilisateurs par temps vocal
            const topVoiceUsers = await UserXP.find({ guildId })
                .sort({ timeInVocal: -1 })
                .limit(5);

            // 6. Statistiques de modération (derniers 30 jours)
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

            const moderationStats = await ModerationLog.aggregate([
                {
                    $match: {
                        guildId,
                        timestamp: { $gte: thirtyDaysAgo }
                    }
                },
                {
                    $group: {
                        _id: '$action',
                        count: { $sum: 1 }
                    }
                }
            ]);

            // Formater les statistiques de modération
            const modStats = {
                BAN: 0,
                UNBAN: 0,
                KICK: 0,
                MUTE: 0,
                UNMUTE: 0
            };

            moderationStats.forEach(stat => {
                if (modStats.hasOwnProperty(stat._id)) {
                    modStats[stat._id] = stat.count;
                }
            });

            // Créer l'embed principal des statistiques
            const statsEmbed = new EmbedBuilder()
                .setColor('#0099ff')
                .setTitle(`📊 Statistiques de ${guild.name}`)
                .setThumbnail(guild.iconURL({ dynamic: true }))
                .addFields(
                    {
                        name: '👥 Membres du serveur',
                        value: `**Total:** ${memberStats.total}\n` +
                               `**Humains:** ${memberStats.humans}\n` +
                               `**Bots:** ${memberStats.bots}`,
                        inline: true
                    },
                    {
                        name: '🟢 Statuts des membres',
                        value: `🟢 En ligne: ${memberStats.online}\n` +
                               `🟡 Absent: ${memberStats.idle}\n` +
                               `🔴 Occupé: ${memberStats.dnd}\n` +
                               `⚫ Hors ligne: ${memberStats.offline}`,
                        inline: true
                    },
                    {
                        name: '💬 Messages totaux',
                        value: `**${totalMessagesCount.toLocaleString()}** messages\nenvoyés par tous les membres`,
                        inline: true
                    },
                    {
                        name: '🎤 Temps vocal total',
                        value: `**${totalVoiceHours}h ${remainingMinutes}m**\npassé en vocal par tous les membres`,
                        inline: true
                    },
                    {
                        name: '📈 Top messages (5)',
                        value: topMessageUsers.length > 0 
                            ? topMessageUsers.map((user, index) => 
                                `${index + 1}. <@${user.userId}>: ${user.messagesCount} messages`
                              ).join('\n')
                            : 'Aucune donnée disponible',
                        inline: true
                    },
                    {
                        name: '🎵 Top vocal (5)',
                        value: topVoiceUsers.length > 0
                            ? topVoiceUsers.map((user, index) => {
                                const hours = Math.floor(user.timeInVocal / 60);
                                const minutes = user.timeInVocal % 60;
                                return `${index + 1}. <@${user.userId}>: ${hours}h ${minutes}m`;
                              }).join('\n')
                            : 'Aucune donnée disponible',
                        inline: true
                    },
                    {
                        name: '🛡️ Modération (30 derniers jours)',
                        value: `🔨 Bannissements: ${modStats.BAN}\n` +
                               `🔓 Débannissements: ${modStats.UNBAN}\n` +
                               `👢 Expulsions: ${modStats.KICK}\n` +
                               `🔇 Mutes: ${modStats.MUTE}\n` +
                               `🔊 Unmutes: ${modStats.UNMUTE}`,
                        inline: false
                    }
                )
                .setTimestamp()
                .setFooter({
                    text: `Demandé par ${message.author.tag}`,
                    iconURL: message.author.displayAvatarURL({ dynamic: true })
                });

            // Ajouter des informations supplémentaires sur le serveur
            if (guild.description) {
                statsEmbed.setDescription(guild.description);
            }

            // Mettre à jour le message avec les statistiques
            await loadingMessage.edit({ embeds: [statsEmbed] });

            // Log de la commande
            console.log(`[LOGS] Statistiques du serveur ${guild.name} demandées par ${message.author.tag}`);

        } catch (error) {
            console.error('[LOGS COMMAND ERROR]', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#ff0000')
                .setTitle('❌ Erreur')
                .setDescription('Une erreur est survenue lors de la récupération des statistiques.')
                .addFields({
                    name: '🔍 Détails',
                    value: error.message || 'Erreur inconnue',
                    inline: false
                })
                .setTimestamp();

            if (message.replied) {
                await message.edit({ embeds: [errorEmbed] });
            } else {
                await message.reply({ embeds: [errorEmbed] });
            }
        }
    }
};