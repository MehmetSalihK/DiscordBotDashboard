// commands/slashcommands/fun/leaderboard.js
// Commande slash pour afficher le classement XP/niveaux du serveur avec pagination

const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const UserXP = require('../../../models/UserXP');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('leaderboard')
        .setDescription('Affiche le classement XP/niveaux du serveur')
        .addIntegerOption(option =>
            option.setName('page')
                .setDescription('Numéro de la page à afficher')
                .setMinValue(1)
                .setRequired(false)
        ),

    /**
     * Exécution de la commande leaderboard (slash command)
     * @param {CommandInteraction} interaction - L'interaction de la commande
     */
    async execute(interaction) {
        try {
            await interaction.deferReply();

            // Récupération de la page demandée
            let page = interaction.options.getInteger('page') || 1;

            const usersPerPage = 10;
            const skip = (page - 1) * usersPerPage;

            // Récupération des données XP du serveur
            const totalUsers = await UserXP.countDocuments({ guildId: interaction.guild.id });
            const totalPages = Math.ceil(totalUsers / usersPerPage);

            if (totalUsers === 0) {
                const noDataEmbed = new EmbedBuilder()
                    .setColor('#ffa500')
                    .setTitle('📊 Classement XP')
                    .setDescription('Aucune donnée XP trouvée pour ce serveur.\nCommencez à envoyer des messages pour apparaître dans le classement !')
                    .setThumbnail(interaction.guild.iconURL({ dynamic: true }))
                    .setTimestamp();

                return interaction.editReply({ embeds: [noDataEmbed] });
            }

            // Validation de la page
            if (page > totalPages) {
                page = totalPages;
            }

            // Récupération des utilisateurs pour la page actuelle
            const users = await UserXP.find({ guildId: interaction.guild.id })
                .sort({ xp: -1 })
                .skip(skip)
                .limit(usersPerPage)
                .lean();

            // Construction du classement
            let leaderboardText = '';
            const startRank = skip + 1;

            for (let i = 0; i < users.length; i++) {
                const user = users[i];
                const rank = startRank + i;
                const member = await interaction.guild.members.fetch(user.userId).catch(() => null);
                const username = member ? member.user.tag : `Utilisateur inconnu (${user.userId})`;

                // Emojis pour le podium
                let rankEmoji = `**${rank}.**`;
                if (rank === 1) rankEmoji = '🥇';
                else if (rank === 2) rankEmoji = '🥈';
                else if (rank === 3) rankEmoji = '🥉';

                // Calcul du niveau
                const level = this.calculateLevel(user.xp);
                const xpForNextLevel = this.getXPForLevel(level + 1);
                const xpForCurrentLevel = this.getXPForLevel(level);
                const progressXP = user.xp - xpForCurrentLevel;
                const neededXP = xpForNextLevel - xpForCurrentLevel;

                leaderboardText += `${rankEmoji} **${username}**\n`;
                leaderboardText += `   📊 Niveau ${level} • ${user.xp.toLocaleString()} XP\n`;
                leaderboardText += `   📈 Progression: ${progressXP}/${neededXP} XP\n`;
                leaderboardText += `   💬 Messages: ${user.messagesCount || 0} • ⏱️ Vocal: ${this.formatTime(user.timeInVocal || 0)}\n\n`;
            }

            // Recherche de la position de l'utilisateur actuel
            const userPosition = await this.getUserPosition(interaction.user.id, interaction.guild.id);
            let userInfo = '';
            if (userPosition.found) {
                userInfo = `\n🔍 **Votre position:** #${userPosition.rank} • Niveau ${userPosition.level} • ${userPosition.xp.toLocaleString()} XP`;
            } else {
                userInfo = '\n💡 Envoyez des messages pour apparaître dans le classement !';
            }

            // Création de l'embed
            const leaderboardEmbed = new EmbedBuilder()
                .setColor('#00d4ff')
                .setTitle(`📊 Classement XP - ${interaction.guild.name}`)
                .setDescription(leaderboardText + userInfo)
                .setThumbnail(interaction.guild.iconURL({ dynamic: true }))
                .setFooter({
                    text: `Page ${page}/${totalPages} • ${totalUsers} membres classés`,
                    iconURL: interaction.user.displayAvatarURL({ dynamic: true })
                })
                .setTimestamp();

            // Création des boutons de navigation
            const row = new ActionRowBuilder();

            if (page > 1) {
                row.addComponents(
                    new ButtonBuilder()
                        .setCustomId(`leaderboard_first_${interaction.user.id}`)
                        .setLabel('⏮️ Première')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId(`leaderboard_prev_${interaction.user.id}_${page - 1}`)
                        .setLabel('⬅️ Précédent')
                        .setStyle(ButtonStyle.Primary)
                );
            }

            if (page < totalPages) {
                row.addComponents(
                    new ButtonBuilder()
                        .setCustomId(`leaderboard_next_${interaction.user.id}_${page + 1}`)
                        .setLabel('Suivant ➡️')
                        .setStyle(ButtonStyle.Primary),
                    new ButtonBuilder()
                        .setCustomId(`leaderboard_last_${interaction.user.id}_${totalPages}`)
                        .setLabel('Dernière ⏭️')
                        .setStyle(ButtonStyle.Secondary)
                );
            }

            // Bouton de rafraîchissement
            row.addComponents(
                new ButtonBuilder()
                    .setCustomId(`leaderboard_refresh_${interaction.user.id}_${page}`)
                    .setLabel('🔄 Actualiser')
                    .setStyle(ButtonStyle.Success)
            );

            const components = row.components.length > 0 ? [row] : [];
            const sentMessage = await interaction.editReply({ embeds: [leaderboardEmbed], components });

            // Collecteur pour les boutons
            if (components.length > 0) {
                const collector = sentMessage.createMessageComponentCollector({
                    time: 300000 // 5 minutes
                });

                collector.on('collect', async (buttonInteraction) => {
                    if (!buttonInteraction.customId.includes(interaction.user.id)) {
                        return buttonInteraction.reply({
                            content: '❌ Vous ne pouvez pas utiliser ces boutons.',
                            ephemeral: true
                        });
                    }

                    await buttonInteraction.deferUpdate();

                    const [, action, userId, newPage] = buttonInteraction.customId.split('_');
                    let targetPage = page;

                    switch (action) {
                        case 'first':
                            targetPage = 1;
                            break;
                        case 'last':
                            targetPage = totalPages;
                            break;
                        case 'prev':
                        case 'next':
                        case 'refresh':
                            targetPage = parseInt(newPage) || page;
                            break;
                    }

                    // Régénération de l'embed pour la nouvelle page
                    try {
                        const newSkip = (targetPage - 1) * usersPerPage;
                        const newUsers = await UserXP.find({ guildId: interaction.guild.id })
                            .sort({ xp: -1 })
                            .skip(newSkip)
                            .limit(usersPerPage)
                            .lean();

                        let newLeaderboardText = '';
                        const newStartRank = newSkip + 1;

                        for (let i = 0; i < newUsers.length; i++) {
                            const user = newUsers[i];
                            const rank = newStartRank + i;
                            const member = await interaction.guild.members.fetch(user.userId).catch(() => null);
                            const username = member ? member.user.tag : `Utilisateur inconnu (${user.userId})`;

                            let rankEmoji = `**${rank}.**`;
                            if (rank === 1) rankEmoji = '🥇';
                            else if (rank === 2) rankEmoji = '🥈';
                            else if (rank === 3) rankEmoji = '🥉';

                            const level = this.calculateLevel(user.xp);
                            const xpForNextLevel = this.getXPForLevel(level + 1);
                            const xpForCurrentLevel = this.getXPForLevel(level);
                            const progressXP = user.xp - xpForCurrentLevel;
                            const neededXP = xpForNextLevel - xpForCurrentLevel;

                            newLeaderboardText += `${rankEmoji} **${username}**\n`;
                            newLeaderboardText += `   📊 Niveau ${level} • ${user.xp.toLocaleString()} XP\n`;
                            newLeaderboardText += `   📈 Progression: ${progressXP}/${neededXP} XP\n`;
                            newLeaderboardText += `   💬 Messages: ${user.messagesCount || 0} • ⏱️ Vocal: ${this.formatTime(user.timeInVocal || 0)}\n\n`;
                        }

                        const newEmbed = new EmbedBuilder()
                            .setColor('#00d4ff')
                            .setTitle(`📊 Classement XP - ${interaction.guild.name}`)
                            .setDescription(newLeaderboardText + userInfo)
                            .setThumbnail(interaction.guild.iconURL({ dynamic: true }))
                            .setFooter({
                                text: `Page ${targetPage}/${totalPages} • ${totalUsers} membres classés`,
                                iconURL: interaction.user.displayAvatarURL({ dynamic: true })
                            })
                            .setTimestamp();

                        // Mise à jour des boutons
                        const newRow = new ActionRowBuilder();

                        if (targetPage > 1) {
                            newRow.addComponents(
                                new ButtonBuilder()
                                    .setCustomId(`leaderboard_first_${interaction.user.id}`)
                                    .setLabel('⏮️ Première')
                                    .setStyle(ButtonStyle.Secondary),
                                new ButtonBuilder()
                                    .setCustomId(`leaderboard_prev_${interaction.user.id}_${targetPage - 1}`)
                                    .setLabel('⬅️ Précédent')
                                    .setStyle(ButtonStyle.Primary)
                            );
                        }

                        if (targetPage < totalPages) {
                            newRow.addComponents(
                                new ButtonBuilder()
                                    .setCustomId(`leaderboard_next_${interaction.user.id}_${targetPage + 1}`)
                                    .setLabel('Suivant ➡️')
                                    .setStyle(ButtonStyle.Primary),
                                new ButtonBuilder()
                                    .setCustomId(`leaderboard_last_${interaction.user.id}_${totalPages}`)
                                    .setLabel('Dernière ⏭️')
                                    .setStyle(ButtonStyle.Secondary)
                            );
                        }

                        newRow.addComponents(
                            new ButtonBuilder()
                                .setCustomId(`leaderboard_refresh_${interaction.user.id}_${targetPage}`)
                                .setLabel('🔄 Actualiser')
                                .setStyle(ButtonStyle.Success)
                        );

                        await buttonInteraction.editReply({
                            embeds: [newEmbed],
                            components: [newRow]
                        });

                    } catch (updateError) {
                        console.error('[LEADERBOARD UPDATE ERROR]', updateError);
                        await buttonInteraction.followUp({
                            content: '❌ Erreur lors de la mise à jour du classement.',
                            ephemeral: true
                        });
                    }
                });

                collector.on('end', async () => {
                    try {
                        const disabledRow = new ActionRowBuilder();
                        row.components.forEach(button => {
                            disabledRow.addComponents(
                                ButtonBuilder.from(button).setDisabled(true)
                            );
                        });
                        await sentMessage.edit({ components: [disabledRow] });
                    } catch (error) {
                        // Ignore les erreurs de modification (message supprimé, etc.)
                    }
                });
            }

            // Log dans la console
            console.log(`[LEADERBOARD SLASH] ${interaction.user.tag} a consulté le classement (page ${page}) sur ${interaction.guild.name}`);

        } catch (error) {
            console.error('[LEADERBOARD SLASH COMMAND ERROR]', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#ff0000')
                .setTitle('❌ Erreur')
                .setDescription('Une erreur est survenue lors de l\'affichage du classement.')
                .addFields({
                    name: '🔍 Détails',
                    value: error.message || 'Erreur inconnue',
                    inline: false
                })
                .setTimestamp();

            if (interaction.deferred) {
                await interaction.editReply({ embeds: [errorEmbed] });
            } else {
                await interaction.reply({ embeds: [errorEmbed] });
            }
        }
    },

    /**
     * Calcule le niveau basé sur l'XP
     * @param {number} xp - L'XP de l'utilisateur
     * @returns {number} Le niveau calculé
     */
    calculateLevel(xp) {
        // Formule: niveau = floor(sqrt(xp / 100))
        // 100 XP = niveau 1, 400 XP = niveau 2, 900 XP = niveau 3, etc.
        return Math.floor(Math.sqrt(xp / 100));
    },

    /**
     * Calcule l'XP nécessaire pour un niveau donné
     * @param {number} level - Le niveau cible
     * @returns {number} L'XP nécessaire
     */
    getXPForLevel(level) {
        // Formule inverse: xp = level² * 100
        return level * level * 100;
    },

    /**
     * Trouve la position d'un utilisateur dans le classement
     * @param {string} userId - L'ID de l'utilisateur
     * @param {string} guildId - L'ID du serveur
     * @returns {Object} Informations sur la position
     */
    async getUserPosition(userId, guildId) {
        try {
            const userXP = await UserXP.findOne({ userId, guildId });
            if (!userXP) {
                return { found: false };
            }

            const rank = await UserXP.countDocuments({
                guildId,
                xp: { $gt: userXP.xp }
            }) + 1;

            return {
                found: true,
                rank,
                level: this.calculateLevel(userXP.xp),
                xp: userXP.xp
            };
        } catch (error) {
            console.error('[GET USER POSITION ERROR]', error);
            return { found: false };
        }
    },

    /**
     * Formate le temps en millisecondes en format lisible
     * @param {number} ms - Le temps en millisecondes
     * @returns {string} Le temps formaté
     */
    formatTime(ms) {
        if (ms < 60000) return '< 1min';
        
        const minutes = Math.floor(ms / 60000);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        
        if (days > 0) {
            return `${days}j ${hours % 24}h`;
        } else if (hours > 0) {
            return `${hours}h ${minutes % 60}min`;
        } else {
            return `${minutes}min`;
        }
    }
};