// commands/slashcommands/moderateur/mute.js
// Commande slash pour mute (timeout) un utilisateur

const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ModerationLog = require('../../../models/ModerationLog');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('mute')
        .setDescription('Met un utilisateur en timeout (mute)')
        .addUserOption(option =>
            option.setName('utilisateur')
                .setDescription('L\'utilisateur à mute')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('durée')
                .setDescription('La durée du timeout (ex: 10m, 1h, 30s)')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('raison')
                .setDescription('La raison du mute')
                .setRequired(false)
                .setMaxLength(512))
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .setDMPermission(false),

    category: 'Modération',

    /**
     * Exécution de la commande mute (commande slash)
     * @param {ChatInputCommandInteraction} interaction - L'interaction de la commande
     */
    async execute(interaction) {
        try {
            // Récupération des options
            const targetUser = interaction.options.getMember('utilisateur');
            const duration = interaction.options.getString('durée') || '10m';
            const reason = interaction.options.getString('raison') || 'Aucune raison spécifiée';

            // Vérification des permissions du bot
            if (!interaction.guild.members.me.permissions.has(PermissionFlagsBits.ModerateMembers)) {
                const botNoPermEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Permission manquante')
                    .setDescription('Je n\'ai pas la permission de modérer les membres.')
                    .setTimestamp();
                
                return interaction.reply({ embeds: [botNoPermEmbed], ephemeral: true });
            }

            // Vérification si l'utilisateur existe et est membre du serveur
            if (!targetUser) {
                const notFoundEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Utilisateur introuvable')
                    .setDescription('L\'utilisateur spécifié est introuvable ou n\'est pas membre du serveur.')
                    .setTimestamp();
                
                return interaction.reply({ embeds: [notFoundEmbed], ephemeral: true });
            }

            // Vérifications de sécurité
            if (targetUser.id === interaction.user.id) {
                const selfMuteEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Action impossible')
                    .setDescription('Vous ne pouvez pas vous mute vous-même.')
                    .setTimestamp();
                
                return interaction.reply({ embeds: [selfMuteEmbed], ephemeral: true });
            }

            if (targetUser.id === interaction.client.user.id) {
                const botMuteEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Action impossible')
                    .setDescription('Je ne peux pas me mute moi-même.')
                    .setTimestamp();
                
                return interaction.reply({ embeds: [botMuteEmbed], ephemeral: true });
            }

            if (targetUser.roles.highest.position >= interaction.member.roles.highest.position) {
                const hierarchyEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Hiérarchie insuffisante')
                    .setDescription('Vous ne pouvez pas mute un membre ayant un rôle égal ou supérieur au vôtre.')
                    .setTimestamp();
                
                return interaction.reply({ embeds: [hierarchyEmbed], ephemeral: true });
            }

            if (!targetUser.moderatable) {
                const notModeratableEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Mute impossible')
                    .setDescription('Je ne peux pas mute ce membre (rôle trop élevé ou permissions insuffisantes).')
                    .setTimestamp();
                
                return interaction.reply({ embeds: [notModeratableEmbed], ephemeral: true });
            }

            // Vérification si l'utilisateur est déjà mute
            if (targetUser.communicationDisabledUntil && targetUser.communicationDisabledUntil > Date.now()) {
                const alreadyMutedEmbed = new EmbedBuilder()
                    .setColor('#ffa500')
                    .setTitle('⚠️ Utilisateur déjà mute')
                    .setDescription(`**${targetUser.user.tag}** est déjà en timeout.`)
                    .addFields({
                        name: '⏰ Fin du timeout',
                        value: `<t:${Math.floor(targetUser.communicationDisabledUntil / 1000)}:R>`,
                        inline: true
                    })
                    .setTimestamp();
                
                return interaction.reply({ embeds: [alreadyMutedEmbed], ephemeral: true });
            }

            // Conversion de la durée en millisecondes
            const durationMs = parseDuration(duration);
            if (!durationMs || durationMs > 28 * 24 * 60 * 60 * 1000) { // Max 28 jours
                const invalidDurationEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Durée invalide')
                    .setDescription('La durée spécifiée est invalide ou dépasse 28 jours.')
                    .addFields({
                        name: '⏰ Formats acceptés',
                        value: '`10s` (10 secondes)\n`5m` (5 minutes)\n`2h` (2 heures)\n`1d` (1 jour)',
                        inline: false
                    })
                    .setTimestamp();
                
                return interaction.reply({ embeds: [invalidDurationEmbed], ephemeral: true });
            }

            // Embed de confirmation
            const confirmEmbed = new EmbedBuilder()
                .setColor('#ffa500')
                .setTitle('⚠️ Confirmation de mute')
                .setDescription(`Êtes-vous sûr de vouloir mute **${targetUser.user.tag}** ?`)
                .addFields(
                    {
                        name: '👤 Utilisateur',
                        value: `${targetUser.user.tag} (${targetUser.id})`,
                        inline: true
                    },
                    {
                        name: '⏰ Durée',
                        value: formatDuration(durationMs),
                        inline: true
                    },
                    {
                        name: '📝 Raison',
                        value: reason,
                        inline: false
                    }
                )
                .setThumbnail(targetUser.user.displayAvatarURL({ dynamic: true }))
                .setFooter({
                    text: 'Réagissez avec ✅ pour confirmer ou ❌ pour annuler (30s)',
                    iconURL: interaction.user.displayAvatarURL({ dynamic: true })
                })
                .setTimestamp();

            const confirmMessage = await interaction.reply({ embeds: [confirmEmbed], fetchReply: true });
            await confirmMessage.react('✅');
            await confirmMessage.react('❌');

            // Collecteur de réactions
            const filter = (reaction, user) => {
                return ['✅', '❌'].includes(reaction.emoji.name) && user.id === interaction.user.id;
            };

            const collector = confirmMessage.createReactionCollector({ 
                filter, 
                time: 30000, 
                max: 1 
            });

            collector.on('collect', async (reaction) => {
                if (reaction.emoji.name === '✅') {
                    try {
                        // Tentative d'envoi d'un message privé
                        try {
                            const dmEmbed = new EmbedBuilder()
                                .setColor('#ff6b6b')
                                .setTitle('🔇 Vous avez été mute')
                                .setDescription(`Vous avez été mis en timeout sur le serveur **${interaction.guild.name}**.`)
                                .addFields(
                                    {
                                        name: '⏰ Durée',
                                        value: formatDuration(durationMs),
                                        inline: true
                                    },
                                    {
                                        name: '📝 Raison',
                                        value: reason,
                                        inline: false
                                    },
                                    {
                                        name: '👮 Modérateur',
                                        value: interaction.user.tag,
                                        inline: true
                                    },
                                    {
                                        name: '📅 Fin du timeout',
                                        value: `<t:${Math.floor((Date.now() + durationMs) / 1000)}:F>`,
                                        inline: true
                                    }
                                )
                                .setTimestamp();

                            await targetUser.send({ embeds: [dmEmbed] });
                        } catch (dmError) {
                            console.log(`[MUTE SLASH] Impossible d'envoyer un MP à ${targetUser.user.tag}:`, dmError.message);
                        }

                        // Application du timeout
                        await targetUser.timeout(durationMs, reason);

                        // Enregistrement dans les logs de modération
                        try {
                            const moderationLog = new ModerationLog({
                                guildId: interaction.guild.id,
                                userId: targetUser.id,
                                moderatorId: interaction.user.id,
                                action: 'MUTE',
                                reason: reason,
                                duration: durationMs,
                                timestamp: new Date()
                            });
                            await moderationLog.save();
                        } catch (logError) {
                            console.error('[MUTE SLASH] Erreur lors de l\'enregistrement du log:', logError);
                        }

                        // Embed de succès
                        const successEmbed = new EmbedBuilder()
                            .setColor('#00ff00')
                            .setTitle('✅ Mute appliqué')
                            .setDescription(`**${targetUser.user.tag}** a été mis en timeout.`)
                            .addFields(
                                {
                                    name: '⏰ Durée',
                                    value: formatDuration(durationMs),
                                    inline: true
                                },
                                {
                                    name: '📝 Raison',
                                    value: reason,
                                    inline: false
                                },
                                {
                                    name: '👮 Modérateur',
                                    value: interaction.user.tag,
                                    inline: true
                                },
                                {
                                    name: '📅 Fin du timeout',
                                    value: `<t:${Math.floor((Date.now() + durationMs) / 1000)}:R>`,
                                    inline: true
                                }
                            )
                            .setThumbnail(targetUser.user.displayAvatarURL({ dynamic: true }))
                            .setTimestamp();

                        await interaction.editReply({ embeds: [successEmbed] });
                        await confirmMessage.reactions.removeAll().catch(() => {});

                        // Log dans la console
                        console.log(`[MUTE SLASH] ${targetUser.user.tag} mute par ${interaction.user.tag} sur ${interaction.guild.name}. Durée: ${formatDuration(durationMs)}, Raison: ${reason}`);

                    } catch (muteError) {
                        console.error('[MUTE SLASH ERROR]', muteError);
                        
                        const errorEmbed = new EmbedBuilder()
                            .setColor('#ff0000')
                            .setTitle('❌ Erreur de mute')
                            .setDescription('Une erreur est survenue lors du mute.')
                            .addFields({
                                name: '🔍 Détails',
                                value: muteError.message || 'Erreur inconnue',
                                inline: false
                            })
                            .setTimestamp();

                        await interaction.editReply({ embeds: [errorEmbed] });
                        await confirmMessage.reactions.removeAll().catch(() => {});
                    }
                } else {
                    // Annulation
                    const cancelEmbed = new EmbedBuilder()
                        .setColor('#6c757d')
                        .setTitle('❌ Mute annulé')
                        .setDescription('Le mute a été annulé.')
                        .setTimestamp();

                    await interaction.editReply({ embeds: [cancelEmbed] });
                    await confirmMessage.reactions.removeAll().catch(() => {});
                }
            });

            collector.on('end', async (collected) => {
                if (collected.size === 0) {
                    const timeoutEmbed = new EmbedBuilder()
                        .setColor('#6c757d')
                        .setTitle('⏰ Temps écoulé')
                        .setDescription('La confirmation de mute a expiré.')
                        .setTimestamp();

                    await interaction.editReply({ embeds: [timeoutEmbed] });
                    await confirmMessage.reactions.removeAll().catch(() => {});
                }
            });

        } catch (error) {
            console.error('[MUTE SLASH COMMAND ERROR]', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#ff0000')
                .setTitle('❌ Erreur')
                .setDescription('Une erreur est survenue lors de l\'exécution de la commande.')
                .addFields({
                    name: '🔍 Détails',
                    value: error.message || 'Erreur inconnue',
                    inline: false
                })
                .setTimestamp();

            if (interaction.replied || interaction.deferred) {
                await interaction.editReply({ embeds: [errorEmbed] });
            } else {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        }
    }
};

/**
 * Parse une durée en format texte vers millisecondes
 * @param {string} duration - La durée (ex: "10m", "1h", "30s")
 * @returns {number|null} La durée en millisecondes ou null si invalide
 */
function parseDuration(duration) {
    const regex = /^(\d+)([smhd])$/i;
    const match = duration.match(regex);
    
    if (!match) return null;
    
    const value = parseInt(match[1]);
    const unit = match[2].toLowerCase();
    
    const multipliers = {
        's': 1000,
        'm': 60 * 1000,
        'h': 60 * 60 * 1000,
        'd': 24 * 60 * 60 * 1000
    };
    
    return value * multipliers[unit];
}

/**
 * Formate une durée en millisecondes vers un format lisible
 * @param {number} ms - La durée en millisecondes
 * @returns {string} La durée formatée
 */
function formatDuration(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) {
        return `${days} jour${days > 1 ? 's' : ''}`;
    } else if (hours > 0) {
        return `${hours} heure${hours > 1 ? 's' : ''}`;
    } else if (minutes > 0) {
        return `${minutes} minute${minutes > 1 ? 's' : ''}`;
    } else {
        return `${seconds} seconde${seconds > 1 ? 's' : ''}`;
    }
}