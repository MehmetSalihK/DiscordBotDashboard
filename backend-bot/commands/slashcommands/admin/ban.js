// commands/slashcommands/admin/ban.js
// Commande slash pour bannir un utilisateur du serveur

const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ModerationLog = require('../../../models/ModerationLog');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ban')
        .setDescription('Bannit un utilisateur du serveur')
        .addUserOption(option =>
            option.setName('utilisateur')
                .setDescription('L\'utilisateur à bannir')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('raison')
                .setDescription('La raison du bannissement')
                .setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
        .setDMPermission(false),

    category: 'Administration',

    /**
     * Exécution de la commande ban (slash command)
     * @param {CommandInteraction} interaction - L'interaction de la commande
     */
    async execute(interaction) {
        try {
            // Vérifier les permissions du bot
            if (!interaction.guild.members.me.permissions.has(PermissionFlagsBits.BanMembers)) {
                return interaction.reply({
                    content: '❌ Je n\'ai pas la permission de bannir des membres.',
                    ephemeral: true
                });
            }

            // Récupérer les options
            const targetUser = interaction.options.getUser('utilisateur');
            const reason = interaction.options.getString('raison') || 'Aucune raison spécifiée';

            // Vérifier si l'utilisateur est déjà banni
            try {
                const banInfo = await interaction.guild.bans.fetch(targetUser.id);
                if (banInfo) {
                    return interaction.reply({
                        content: '❌ Cet utilisateur est déjà banni du serveur.',
                        ephemeral: true
                    });
                }
            } catch (error) {
                // L'utilisateur n'est pas banni, on peut continuer
            }

            // Récupérer le membre s'il est encore sur le serveur
            const targetMember = interaction.guild.members.cache.get(targetUser.id);

            // Vérifications de sécurité
            if (targetUser.id === interaction.user.id) {
                return interaction.reply({
                    content: '❌ Vous ne pouvez pas vous bannir vous-même.',
                    ephemeral: true
                });
            }

            if (targetUser.id === interaction.client.user.id) {
                return interaction.reply({
                    content: '❌ Je ne peux pas me bannir moi-même.',
                    ephemeral: true
                });
            }

            if (targetMember) {
                // Vérifier la hiérarchie des rôles
                if (targetMember.roles.highest.position >= interaction.member.roles.highest.position) {
                    return interaction.reply({
                        content: '❌ Vous ne pouvez pas bannir un membre ayant un rôle égal ou supérieur au vôtre.',
                        ephemeral: true
                    });
                }

                if (targetMember.roles.highest.position >= interaction.guild.members.me.roles.highest.position) {
                    return interaction.reply({
                        content: '❌ Je ne peux pas bannir un membre ayant un rôle égal ou supérieur au mien.',
                        ephemeral: true
                    });
                }

                // Vérifier si le membre a la permission de bannir (protection admin)
                if (targetMember.permissions.has(PermissionFlagsBits.BanMembers)) {
                    return interaction.reply({
                        content: '❌ Je ne peux pas bannir un membre ayant des permissions d\'administration.',
                        ephemeral: true
                    });
                }
            }

            const fullReason = `Banni par ${interaction.user.tag} | ${reason}`;

            // Créer l'embed de confirmation
            const confirmEmbed = new EmbedBuilder()
                .setColor('#ff0000')
                .setTitle('🔨 Confirmation de bannissement')
                .setDescription(`Êtes-vous sûr de vouloir bannir **${targetUser.tag}** ?`)
                .addFields(
                    {
                        name: '👤 Utilisateur',
                        value: `${targetUser.tag} (${targetUser.id})`,
                        inline: true
                    },
                    {
                        name: '📝 Raison',
                        value: reason,
                        inline: true
                    },
                    {
                        name: '⚠️ Statut',
                        value: targetMember ? 'Membre du serveur' : 'Utilisateur externe',
                        inline: true
                    }
                )
                .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                .setTimestamp()
                .setFooter({
                    text: 'Réagissez avec ✅ pour confirmer ou ❌ pour annuler',
                    iconURL: interaction.guild.iconURL({ dynamic: true })
                });

            await interaction.reply({ embeds: [confirmEmbed] });
            const confirmMessage = await interaction.fetchReply();
            
            // Ajouter les réactions
            await confirmMessage.react('✅');
            await confirmMessage.react('❌');

            // Créer un collecteur de réactions
            const filter = (reaction, user) => {
                return ['✅', '❌'].includes(reaction.emoji.name) && user.id === interaction.user.id;
            };

            const collector = confirmMessage.createReactionCollector({ filter, time: 30000, max: 1 });

            collector.on('collect', async (reaction) => {
                if (reaction.emoji.name === '✅') {
                    try {
                        // Essayer d'envoyer un message privé à l'utilisateur avant le ban
                        if (targetMember) {
                            try {
                                const dmEmbed = new EmbedBuilder()
                                    .setColor('#ff0000')
                                    .setTitle('🔨 Vous avez été banni')
                                    .setDescription(`Vous avez été banni du serveur **${interaction.guild.name}**.`)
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
                                    .setTimestamp()
                                    .setFooter({
                                        text: interaction.guild.name,
                                        iconURL: interaction.guild.iconURL({ dynamic: true })
                                    });

                                await targetUser.send({ embeds: [dmEmbed] });
                            } catch (error) {
                                // L'utilisateur a probablement désactivé les DM
                                console.log(`Impossible d'envoyer un DM à ${targetUser.tag}`);
                            }
                        }

                        // Bannir l'utilisateur
                        await interaction.guild.members.ban(targetUser.id, {
                            reason: fullReason,
                            deleteMessageDays: 1 // Supprimer les messages des dernières 24h
                        });

                        // Créer l'embed de succès
                        const successEmbed = new EmbedBuilder()
                            .setColor('#00ff00')
                            .setTitle('✅ Bannissement effectué')
                            .setDescription(`**${targetUser.tag}** a été banni avec succès.`)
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
                            .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                            .setTimestamp()
                            .setFooter({
                                text: 'Système de modération',
                                iconURL: interaction.guild.iconURL({ dynamic: true })
                            });

                        await interaction.editReply({ embeds: [successEmbed] });
                        await confirmMessage.reactions.removeAll();

                        // Enregistrer dans les logs de modération
                        try {
                            const moderationLog = new ModerationLog({
                                guildId: interaction.guild.id,
                                action: 'BAN',
                                targetUserId: targetUser.id,
                                targetUserTag: targetUser.tag,
                                moderatorId: interaction.user.id,
                                moderatorTag: interaction.user.tag,
                                reason: reason,
                                timestamp: new Date()
                            });
                            
                            await moderationLog.save();
                        } catch (error) {
                            console.error('❌ Erreur lors de l\'enregistrement du log de modération:', error);
                        }

                    } catch (error) {
                        console.error('❌ Erreur lors du bannissement:', error);
                        
                        const errorEmbed = new EmbedBuilder()
                            .setColor('#ff0000')
                            .setTitle('❌ Erreur')
                            .setDescription('Une erreur est survenue lors du bannissement.')
                            .addFields({
                                name: '🔍 Détails',
                                value: error.message || 'Erreur inconnue',
                                inline: false
                            })
                            .setTimestamp();

                        await interaction.editReply({ embeds: [errorEmbed] });
                        await confirmMessage.reactions.removeAll();
                    }
                } else if (reaction.emoji.name === '❌') {
                    const cancelEmbed = new EmbedBuilder()
                        .setColor('#ffa500')
                        .setTitle('❌ Bannissement annulé')
                        .setDescription('Le bannissement a été annulé.')
                        .setTimestamp();

                    await interaction.editReply({ embeds: [cancelEmbed] });
                    await confirmMessage.reactions.removeAll();
                }
            });

            collector.on('end', async (collected) => {
                if (collected.size === 0) {
                    const timeoutEmbed = new EmbedBuilder()
                        .setColor('#808080')
                        .setTitle('⏰ Temps écoulé')
                        .setDescription('Le bannissement a été annulé (temps d\'attente dépassé).')
                        .setTimestamp();

                    await interaction.editReply({ embeds: [timeoutEmbed] });
                    await confirmMessage.reactions.removeAll();
                }
            });

        } catch (error) {
            console.error('[BAN SLASH COMMAND ERROR]', error);
            
            const errorResponse = {
                content: '❌ Une erreur est survenue lors de l\'exécution de la commande.',
                ephemeral: true
            };

            if (interaction.replied || interaction.deferred) {
                await interaction.editReply(errorResponse);
            } else {
                await interaction.reply(errorResponse);
            }
        }
    }
};