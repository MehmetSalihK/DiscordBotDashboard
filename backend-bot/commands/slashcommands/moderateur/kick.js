// commands/slashcommands/moderateur/kick.js
// Commande slash pour expulser un utilisateur du serveur

const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ModerationLog = require('../../../models/ModerationLog');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('kick')
        .setDescription('Expulse un utilisateur du serveur')
        .addUserOption(option =>
            option.setName('utilisateur')
                .setDescription('L\'utilisateur à expulser')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('raison')
                .setDescription('La raison de l\'expulsion')
                .setRequired(false)
                .setMaxLength(512))
        .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
        .setDMPermission(false),

    category: 'Modération',

    /**
     * Exécution de la commande kick (commande slash)
     * @param {ChatInputCommandInteraction} interaction - L'interaction de la commande
     */
    async execute(interaction) {
        try {
            // Récupération des options
            const targetUser = interaction.options.getMember('utilisateur');
            const reason = interaction.options.getString('raison') || 'Aucune raison spécifiée';

            // Vérification des permissions du bot
            if (!interaction.guild.members.me.permissions.has(PermissionFlagsBits.KickMembers)) {
                const botNoPermEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Permission manquante')
                    .setDescription('Je n\'ai pas la permission d\'expulser des membres.')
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
                const selfKickEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Action impossible')
                    .setDescription('Vous ne pouvez pas vous expulser vous-même.')
                    .setTimestamp();
                
                return interaction.reply({ embeds: [selfKickEmbed], ephemeral: true });
            }

            if (targetUser.id === interaction.client.user.id) {
                const botKickEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Action impossible')
                    .setDescription('Je ne peux pas m\'expulser moi-même.')
                    .setTimestamp();
                
                return interaction.reply({ embeds: [botKickEmbed], ephemeral: true });
            }

            if (targetUser.roles.highest.position >= interaction.member.roles.highest.position) {
                const hierarchyEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Hiérarchie insuffisante')
                    .setDescription('Vous ne pouvez pas expulser un membre ayant un rôle égal ou supérieur au vôtre.')
                    .setTimestamp();
                
                return interaction.reply({ embeds: [hierarchyEmbed], ephemeral: true });
            }

            if (!targetUser.kickable) {
                const notKickableEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Expulsion impossible')
                    .setDescription('Je ne peux pas expulser ce membre (rôle trop élevé ou permissions insuffisantes).')
                    .setTimestamp();
                
                return interaction.reply({ embeds: [notKickableEmbed], ephemeral: true });
            }

            // Embed de confirmation
            const confirmEmbed = new EmbedBuilder()
                .setColor('#ffa500')
                .setTitle('⚠️ Confirmation d\'expulsion')
                .setDescription(`Êtes-vous sûr de vouloir expulser **${targetUser.user.tag}** ?`)
                .addFields(
                    {
                        name: '👤 Utilisateur',
                        value: `${targetUser.user.tag} (${targetUser.id})`,
                        inline: true
                    },
                    {
                        name: '📝 Raison',
                        value: reason,
                        inline: true
                    },
                    {
                        name: '⚡ Action',
                        value: 'Expulsion du serveur',
                        inline: true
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
                                .setTitle('👢 Vous avez été expulsé')
                                .setDescription(`Vous avez été expulsé du serveur **${interaction.guild.name}**.`)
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
                            console.log(`[KICK SLASH] Impossible d'envoyer un MP à ${targetUser.user.tag}:`, dmError.message);
                        }

                        // Expulsion du membre
                        await targetUser.kick(reason);

                        // Enregistrement dans les logs de modération
                        try {
                            const moderationLog = new ModerationLog({
                                guildId: interaction.guild.id,
                                userId: targetUser.id,
                                moderatorId: interaction.user.id,
                                action: 'KICK',
                                reason: reason,
                                timestamp: new Date()
                            });
                            await moderationLog.save();
                        } catch (logError) {
                            console.error('[KICK SLASH] Erreur lors de l\'enregistrement du log:', logError);
                        }

                        // Embed de succès
                        const successEmbed = new EmbedBuilder()
                            .setColor('#00ff00')
                            .setTitle('✅ Expulsion réussie')
                            .setDescription(`**${targetUser.user.tag}** a été expulsé du serveur.`)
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
                                    value: `<t:${Math.floor(Date.now() / 1000)}:R>`,
                                    inline: true
                                }
                            )
                            .setThumbnail(targetUser.user.displayAvatarURL({ dynamic: true }))
                            .setTimestamp();

                        await interaction.editReply({ embeds: [successEmbed] });
                        await confirmMessage.reactions.removeAll().catch(() => {});

                        // Log dans la console
                        console.log(`[KICK SLASH] ${targetUser.user.tag} expulsé par ${interaction.user.tag} sur ${interaction.guild.name}. Raison: ${reason}`);

                    } catch (kickError) {
                        console.error('[KICK SLASH ERROR]', kickError);
                        
                        const errorEmbed = new EmbedBuilder()
                            .setColor('#ff0000')
                            .setTitle('❌ Erreur d\'expulsion')
                            .setDescription('Une erreur est survenue lors de l\'expulsion.')
                            .addFields({
                                name: '🔍 Détails',
                                value: kickError.message || 'Erreur inconnue',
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
                        .setTitle('❌ Expulsion annulée')
                        .setDescription('L\'expulsion a été annulée.')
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
                        .setDescription('La confirmation d\'expulsion a expiré.')
                        .setTimestamp();

                    await interaction.editReply({ embeds: [timeoutEmbed] });
                    await confirmMessage.reactions.removeAll().catch(() => {});
                }
            });

        } catch (error) {
            console.error('[KICK SLASH COMMAND ERROR]', error);
            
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