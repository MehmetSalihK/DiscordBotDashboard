// commands/slashcommands/utils/stats.js
// Commande pour afficher les statistiques des membres du serveur

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stats')
        .setDescription('Affiche les statistiques des membres du serveur'),

    /**
     * Exécution de la commande stats (slash command)
     * @param {Object} param0 - Paramètres de la commande
     * @param {CommandInteraction} param0.interaction - L'interaction de la commande
     */
    async execute({ interaction }) {
        try {
            await interaction.deferReply(); // Différer la réponse car le calcul peut prendre du temps
            
            const guild = interaction.guild;
            const embed = await this.createStatsEmbed(guild);
            
            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error('[STATS COMMAND ERROR]', error);
            await interaction.editReply({
                content: '❌ Une erreur est survenue lors de la récupération des statistiques.',
            });
        }
    },

    /**
     * Crée l'embed avec les statistiques du serveur
     * @param {Guild} guild - Le serveur Discord
     * @returns {EmbedBuilder} L'embed formaté
     */
    async createStatsEmbed(guild) {
        await guild.members.fetch();
        await guild.channels.fetch();
        await guild.roles.fetch();

        const memberStats = this.calculateMemberStats(guild);
        const presenceStats = this.calculatePresenceStats(guild);
        const roleStats = this.calculateRoleStats(guild);
        const channelStats = this.calculateChannelStats(guild);
        const activityStats = this.calculateActivityStats(guild);
        const timeStats = this.calculateTimeStats(guild);
        const boostStats = this.calculateBoostStats(guild);

        const embed = new EmbedBuilder()
            .setColor('#00ff00')
            .setTitle(`📊 Statistiques détaillées: ${guild.name}`)
            .setThumbnail(guild.iconURL({ dynamic: true, size: 256 }))
            .addFields(
                {
                    name: '👥 Membres',
                    value: `**Total:** ${memberStats.total}\n**Humains:** ${memberStats.humans} (${memberStats.humanPercentage}%)\n**Bots:** ${memberStats.bots} (${memberStats.botPercentage}%)\n**Nouveaux (7j):** ${memberStats.newMembers}`,
                    inline: true
                },
                {
                    name: '🟢 Présences',
                    value: `**En ligne:** ${presenceStats.online}\n**Absent:** ${presenceStats.idle}\n**Occupé:** ${presenceStats.dnd}\n**Hors ligne:** ${presenceStats.offline}`,
                    inline: true
                },
                {
                    name: '🎭 Rôles',
                    value: `**Total:** ${roleStats.total}\n**Avec couleur:** ${roleStats.colored}\n**Séparés:** ${roleStats.hoisted}\n**Mentionnables:** ${roleStats.mentionable}`,
                    inline: true
                },
                {
                    name: '📝 Salons',
                    value: `**Total:** ${channelStats.total}\n**Texte:** ${channelStats.text}\n**Vocal:** ${channelStats.voice}\n**Catégories:** ${channelStats.categories}\n**Annonces:** ${channelStats.announcements}`,
                    inline: true
                },
                {
                    name: '🎮 Activités',
                    value: `**Jeux:** ${activityStats.gaming}\n**Streaming:** ${activityStats.streaming}\n**Écoute:** ${activityStats.listening}\n**Regarde:** ${activityStats.watching}`,
                    inline: true
                },
                {
                    name: '⏰ Temps',
                    value: `**Âge du serveur:** ${timeStats.serverAge}\n**Membre le plus ancien:** ${timeStats.oldestMember}\n**Membre le plus récent:** ${timeStats.newestMember}`,
                    inline: true
                },
                {
                    name: '🚀 Boost',
                    value: `**Niveau:** ${boostStats.tier}\n**Boosts:** ${boostStats.boosts}/${boostStats.maxBoosts}\n**Boosters:** ${boostStats.boosters}\n**Progression:** ${boostStats.progress}`,
                    inline: false
                }
            )
            .setTimestamp()
            .setFooter({
                text: `Statistiques générées • ${guild.memberCount} membres`,
                iconURL: guild.iconURL({ dynamic: true })
            });

        return embed;
    },

    /**
     * Calcule les statistiques des membres
     * @param {Guild} guild - Le serveur Discord
     * @returns {Object} Les statistiques des membres
     */
    calculateMemberStats(guild) {
        const members = guild.members.cache;
        const total = members.size;
        const bots = members.filter(member => member.user.bot).size;
        const humans = total - bots;
        const humanPercentage = Math.round((humans / total) * 100);
        const botPercentage = Math.round((bots / total) * 100);
        const weekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
        const newMembers = members.filter(member => member.joinedTimestamp > weekAgo).size;

        return { total, humans, bots, humanPercentage, botPercentage, newMembers };
    },

    /**
     * Calcule les statistiques de présence
     * @param {Guild} guild - Le serveur Discord
     * @returns {Object} Les statistiques de présence
     */
    calculatePresenceStats(guild) {
        const members = guild.members.cache;
        const online = members.filter(member => member.presence?.status === 'online').size;
        const idle = members.filter(member => member.presence?.status === 'idle').size;
        const dnd = members.filter(member => member.presence?.status === 'dnd').size;
        const offline = members.size - online - idle - dnd;

        return { online, idle, dnd, offline };
    },

    /**
     * Calcule les statistiques des rôles
     * @param {Guild} guild - Le serveur Discord
     * @returns {Object} Les statistiques des rôles
     */
    calculateRoleStats(guild) {
        const roles = guild.roles.cache;
        const total = roles.size;
        const colored = roles.filter(role => role.color !== 0).size;
        const hoisted = roles.filter(role => role.hoist).size;
        const mentionable = roles.filter(role => role.mentionable).size;

        return { total, colored, hoisted, mentionable };
    },

    /**
     * Calcule les statistiques des salons
     * @param {Guild} guild - Le serveur Discord
     * @returns {Object} Les statistiques des salons
     */
    calculateChannelStats(guild) {
        const channels = guild.channels.cache;
        const total = channels.size;
        const text = channels.filter(channel => channel.type === 0).size; // GuildText
        const voice = channels.filter(channel => channel.type === 2).size; // GuildVoice
        const categories = channels.filter(channel => channel.type === 4).size; // GuildCategory
        const announcements = channels.filter(channel => channel.type === 5).size; // GuildAnnouncement
        const stage = channels.filter(channel => channel.type === 13).size; // GuildStageVoice
        const forum = channels.filter(channel => channel.type === 15).size; // GuildForum
        const threads = channels.filter(channel => 
            channel.type === 11 || channel.type === 12 // PublicThread, PrivateThread
        ).size;

        return { 
            total, 
            text, 
            voice, 
            categories, 
            announcements, 
            stage, 
            forum, 
            threads 
        };
    },

    /**
     * Calcule les statistiques d'activité
     * @param {Guild} guild - Le serveur Discord
     * @returns {Object} Les statistiques d'activité
     */
    calculateActivityStats(guild) {
        const members = guild.members.cache;
        let gaming = 0, streaming = 0, listening = 0, watching = 0;

        members.forEach(member => {
            if (member.presence?.activities) {
                member.presence.activities.forEach(activity => {
                    switch (activity.type) {
                        case 0: gaming++; break; // Playing
                        case 1: streaming++; break; // Streaming
                        case 2: listening++; break; // Listening
                        case 3: watching++; break; // Watching
                    }
                });
            }
        });

        return { gaming, streaming, listening, watching };
    },

    /**
     * Calcule les statistiques temporelles
     * @param {Guild} guild - Le serveur Discord
     * @returns {Object} Les statistiques temporelles
     */
    calculateTimeStats(guild) {
        const now = Date.now();
        const serverAge = Math.floor((now - guild.createdTimestamp) / (1000 * 60 * 60 * 24));
        
        const members = guild.members.cache.filter(member => !member.user.bot);
        const sortedByJoin = members.sort((a, b) => a.joinedTimestamp - b.joinedTimestamp);
        
        const oldestMember = sortedByJoin.first();
        const newestMember = sortedByJoin.last();
        
        const oldestDays = oldestMember ? Math.floor((now - oldestMember.joinedTimestamp) / (1000 * 60 * 60 * 24)) : 0;
        const newestDays = newestMember ? Math.floor((now - newestMember.joinedTimestamp) / (1000 * 60 * 60 * 24)) : 0;

        return {
            serverAge: `${serverAge} jours`,
            oldestMember: `${oldestDays} jours`,
            newestMember: `${newestDays} jours`
        };
    },

    /**
     * Calcule les statistiques de boost
     * @param {Guild} guild - Le serveur Discord
     * @returns {Object} Les statistiques de boost
     */
    calculateBoostStats(guild) {
        const tier = guild.premiumTier;
        const boosts = guild.premiumSubscriptionCount || 0;
        const boosters = guild.members.cache.filter(member => member.premiumSince).size;
        
        const boostRequirements = [2, 7, 14];
        const maxBoosts = boostRequirements[tier] || boostRequirements[boostRequirements.length - 1];
        const nextTierBoosts = boostRequirements[tier] || 'Max';
        const progress = tier < 3 ? `${boosts}/${nextTierBoosts}` : 'Maximum atteint';

        return {
            tier: `Niveau ${tier}`,
            boosts,
            maxBoosts,
            boosters,
            progress
        };
    }
};