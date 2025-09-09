// commands/slashcommands/moderateur/unmute.js
// Commande slash pour retirer le mute (timeout) d'un utilisateur

const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ModerationLog = require('../../../models/ModerationLog');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('unmute')
        .setDescription('Retire le timeout (unmute) d\'un utilisateur')
        .addUserOption(option =>
            option.setName('utilisateur')
                .setDescription('L\'utilisateur à unmute')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('raison')
                .setDescription('La raison de l\'unmute')
                .setRequired(false)
                .setMaxLength(512))
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .setDMPermission(false),

    category: 'Modération',

    /**
     * Exécution de la commande unmute (commande slash)
     * @param {ChatInputCommandInteraction} interaction - L'interaction de la commande
     */
    async execute(interaction) {
        try {
            // Récupération des options
            const targetUser = interaction.options.getMember('utilisateur');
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
                const selfUnmuteEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Action impossible')
                    .setDescription('Vous ne pouvez pas vous unmute vous-même.')
                    .setTimestamp();
                
                return interaction.reply({ embeds: [selfUnmuteEmbed], ephemeral: true });
            }

            if (targetUser.id === interaction.client.user.id) {
                const botUnmuteEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Action impossible')
                    .setDescription('Je ne peux pas me unmute moi-même.')
                    .setTimestamp();
                
                return interaction.reply({ embeds: [botUnmuteEmbed], ephemeral: true });
            }

            if (targetUser.roles.highest.position >= interaction.member.roles.highest.position) {
                const hierarchyEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Hiérarchie insuffisante')
                    .setDescription('Vous ne pouvez pas unmute un membre ayant un rôle égal ou supérieur au vôtre.')
                    .setTimestamp();
                
                return interaction.reply({ embeds: [hierarchyEmbed], ephemeral: true });
            }

            if (!targetUser.moderatable) {
                const notModeratableEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Unmute impossible')
                    .setDescription('Je ne peux pas unmute ce membre (rôle trop élevé ou permissions insuffisantes).')
                    .setTimestamp();
                
                return interaction.reply({ embeds: [notModeratableEmbed], ephemeral: true });
            }

            // Vérification si l'utilisateur est mute
            if (!targetUser.communicationDisabledUntil || targetUser.communicationDisabledUntil <= Date.now()) {
                const notMutedEmbed = new EmbedBuilder()
                    .setColor('#ffa500')
                    .setTitle('⚠️ Utilisateur non mute')
                    .setDescription(`**${targetUser.user.tag}** n'est pas en timeout.`)
                    .setTimestamp();
                
                return interaction.reply({ embeds: [notMutedEmbed], ephemeral: true });
            }

            // Embed de confirmation
            const confirmEmbed = new EmbedBuilder()
                .setColor('#ffa500')
                .setTitle('⚠️ Confirmation d\'unmute')
                .setDescription(`Êtes-vous sûr de vouloir unmute **${targetUser.user.tag}** ?`)
                .addFields(
                    {
                        name: '👤 Utilisateur',
                        value: `${targetUser.user.tag} (${targetUser.id})`,
                        inline: true
                    },
                    {
                        name: '⏰ Fin du timeout actuel',
                        value: `<t:${Math.floor(targetUser.communicationDisabledUntil / 1000)}:R>`,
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
                                .setColor('#00ff00')
                                .setTitle('🔊 Votre timeout a été retiré')
                                .setDescription(`Votre timeout a été retiré sur le serveur **${interaction.guild.name}**.`)
                                .addFields(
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
                                        name: '📅 Date',
                                        value: `<t:${Math.floor(Date.now() / 1000)}:F>`,
                                        inline: true
                                    }
                                )
                                .setTimestamp();

                            await targetUser.send({ embeds: [dmEmbed] });
                        } catch (dmError) {
                            console.log(`[UNMUTE SLASH] Impossible d'envoyer un MP à ${targetUser.user.tag}:`, dmError.message);
                        }

                        // Retrait du timeout
                        await targetUser.timeout(null, reason);

                        // Enregistrement dans les logs de modération
                        try {
                            const moderationLog = new ModerationLog({
                                guildId: interaction.guild.id,
                                userId: targetUser.id,
                                moderatorId: interaction.user.id,
                                action: 'UNMUTE',
                                reason: reason,
                                timestamp: new Date()
                            });
                            await moderationLog.save();
                        } catch (logError) {
                            console.error('[UNMUTE SLASH] Erreur lors de l\'enregistrement du log:', logError);
                        }

                        // Embed de succès
                        const successEmbed = new EmbedBuilder()
                            .setColor('#00ff00')
                            .setTitle('✅ Unmute appliqué')
                            .setDescription(`**${targetUser.user.tag}** a été unmute.`)
                            .addFields(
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
                                    name: '📅 Date',
                                    value: `<t:${Math.floor(Date.now() / 1000)}:F>`,
                                    inline: true
                                }
                            )
                            .setThumbnail(targetUser.user.displayAvatarURL({ dynamic: true }))
                            .setTimestamp();

                        await interaction.editReply({ embeds: [successEmbed] });
                        await confirmMessage.reactions.removeAll().catch(() => {});

                        // Log dans la console
                        console.log(`[UNMUTE SLASH] ${targetUser.user.tag} unmute par ${interaction.user.tag} sur ${interaction.guild.name}. Raison: ${reason}`);

                    } catch (unmuteError) {
                        console.error('[UNMUTE SLASH ERROR]', unmuteError);
                        
                        const errorEmbed = new EmbedBuilder()
                            .setColor('#ff0000')
                            .setTitle('❌ Erreur d\'unmute')
                            .setDescription('Une erreur est survenue lors de l\'unmute.')
                            .addFields({
                                name: '🔍 Détails',
                                value: unmuteError.message || 'Erreur inconnue',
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
                        .setTitle('❌ Unmute annulé')
                        .setDescription('L\'unmute a été annulé.')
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
                        .setDescription('La confirmation d\'unmute a expiré.')
                        .setTimestamp();

                    await interaction.editReply({ embeds: [timeoutEmbed] });
                    await confirmMessage.reactions.removeAll().catch(() => {});
                }
            });

        } catch (error) {
            console.error('[UNMUTE SLASH COMMAND ERROR]', error);
            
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