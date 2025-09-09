// commands/slashcommands/admin/unban.js
// Commande slash pour débannir un utilisateur du serveur

const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ModerationLog = require('../../../models/ModerationLog');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('unban')
        .setDescription('Débannit un utilisateur du serveur par son ID')
        .addStringOption(option =>
            option.setName('userid')
                .setDescription('L\'ID de l\'utilisateur à débannir')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('raison')
                .setDescription('La raison du débannissement')
                .setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
        .setDMPermission(false),

    category: 'Administration',

    /**
     * Exécution de la commande unban (commande slash)
     * @param {ChatInputCommandInteraction} interaction - L'interaction de la commande
     */
    async execute(interaction) {
        try {
            // Vérifier les permissions du bot
            if (!interaction.guild.members.me.permissions.has(PermissionFlagsBits.BanMembers)) {
                return interaction.reply({
                    content: '❌ Je n\'ai pas la permission de débannir des membres.',
                    ephemeral: true
                });
            }

            const userId = interaction.options.getString('userid');
            const reason = interaction.options.getString('raison') || 'Aucune raison spécifiée';

            // Vérifier si l'ID est valide (format Discord)
            if (!/^\d{17,19}$/.test(userId)) {
                return interaction.reply({
                    content: '❌ L\'ID utilisateur fourni n\'est pas valide. Il doit contenir entre 17 et 19 chiffres.',
                    ephemeral: true
                });
            }

            // Vérifier si l'utilisateur est banni
            let banInfo;
            try {
                banInfo = await interaction.guild.bans.fetch(userId);
            } catch (error) {
                return interaction.reply({
                    content: '❌ Cet utilisateur n\'est pas banni ou l\'ID est incorrect.',
                    ephemeral: true
                });
            }

            // Récupérer les informations de l'utilisateur banni
            const bannedUser = banInfo.user;

            // Vérifications de sécurité
            if (bannedUser.id === interaction.user.id) {
                return interaction.reply({
                    content: '❌ Vous ne pouvez pas vous débannir vous-même.',
                    ephemeral: true
                });
            }

            if (bannedUser.id === interaction.client.user.id) {
                return interaction.reply({
                    content: '❌ Je ne peux pas me débannir moi-même.',
                    ephemeral: true
                });
            }

            const fullReason = `Débanni par ${interaction.user.tag} | ${reason}`;

            // Créer l'embed de confirmation
            const confirmEmbed = new EmbedBuilder()
                .setColor('#00ff00')
                .setTitle('🔓 Confirmation de débannissement')
                .setDescription(`Êtes-vous sûr de vouloir débannir **${bannedUser.tag}** ?`)
                .addFields(
                    {
                        name: '👤 Utilisateur',
                        value: `${bannedUser.tag} (${bannedUser.id})`,
                        inline: true
                    },
                    {
                        name: '📝 Raison du débannissement',
                        value: reason,
                        inline: true
                    },
                    {
                        name: '📋 Raison du bannissement original',
                        value: banInfo.reason || 'Aucune raison enregistrée',
                        inline: false
                    }
                )
                .setThumbnail(bannedUser.displayAvatarURL({ dynamic: true }))
                .setTimestamp()
                .setFooter({
                    text: 'Réagissez avec ✅ pour confirmer ou ❌ pour annuler',
                    iconURL: interaction.guild.iconURL({ dynamic: true })
                });

            const response = await interaction.reply({ embeds: [confirmEmbed], fetchReply: true });
            
            // Ajouter les réactions
            await response.react('✅');
            await response.react('❌');

            // Créer un collecteur de réactions
            const filter = (reaction, user) => {
                return ['✅', '❌'].includes(reaction.emoji.name) && user.id === interaction.user.id;
            };

            const collector = response.createReactionCollector({ filter, time: 30000, max: 1 });

            collector.on('collect', async (reaction) => {
                if (reaction.emoji.name === '✅') {
                    try {
                        // Débannir l'utilisateur
                        await interaction.guild.members.unban(userId, fullReason);

                        // Créer l'embed de succès
                        const successEmbed = new EmbedBuilder()
                            .setColor('#00ff00')
                            .setTitle('✅ Débannissement effectué')
                            .setDescription(`**${bannedUser.tag}** a été débanni avec succès.`)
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
                            .setThumbnail(bannedUser.displayAvatarURL({ dynamic: true }))
                            .setTimestamp()
                            .setFooter({
                                text: 'Système de modération',
                                iconURL: interaction.guild.iconURL({ dynamic: true })
                            });

                        await interaction.editReply({ embeds: [successEmbed] });
                        await response.reactions.removeAll();

                        // Essayer d'envoyer un message privé à l'utilisateur
                        try {
                            const dmEmbed = new EmbedBuilder()
                                .setColor('#00ff00')
                                .setTitle('🔓 Vous avez été débanni')
                                .setDescription(`Vous avez été débanni du serveur **${interaction.guild.name}**.`)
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

                            await bannedUser.send({ embeds: [dmEmbed] });
                        } catch (error) {
                            // L'utilisateur a probablement désactivé les DM
                            console.log(`Impossible d'envoyer un DM à ${bannedUser.tag}`);
                        }

                        // Enregistrer dans les logs de modération
                        try {
                            const moderationLog = new ModerationLog({
                                guildId: interaction.guild.id,
                                action: 'UNBAN',
                                targetUserId: bannedUser.id,
                                targetUserTag: bannedUser.tag,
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
                        console.error('❌ Erreur lors du débannissement:', error);
                        
                        const errorEmbed = new EmbedBuilder()
                            .setColor('#ff0000')
                            .setTitle('❌ Erreur')
                            .setDescription('Une erreur est survenue lors du débannissement.')
                            .addFields({
                                name: '🔍 Détails',
                                value: error.message || 'Erreur inconnue',
                                inline: false
                            })
                            .setTimestamp();

                        await interaction.editReply({ embeds: [errorEmbed] });
                        await response.reactions.removeAll();
                    }
                } else if (reaction.emoji.name === '❌') {
                    const cancelEmbed = new EmbedBuilder()
                        .setColor('#ffa500')
                        .setTitle('❌ Débannissement annulé')
                        .setDescription('Le débannissement a été annulé.')
                        .setTimestamp();

                    await interaction.editReply({ embeds: [cancelEmbed] });
                    await response.reactions.removeAll();
                }
            });

            collector.on('end', async (collected) => {
                if (collected.size === 0) {
                    const timeoutEmbed = new EmbedBuilder()
                        .setColor('#808080')
                        .setTitle('⏰ Temps écoulé')
                        .setDescription('Le débannissement a été annulé (temps d\'attente dépassé).')
                        .setTimestamp();

                    await interaction.editReply({ embeds: [timeoutEmbed] });
                    await response.reactions.removeAll();
                }
            });

        } catch (error) {
            console.error('[UNBAN SLASH COMMAND ERROR]', error);
            
            const errorMessage = '❌ Une erreur est survenue lors de l\'exécution de la commande.';
            
            if (interaction.replied || interaction.deferred) {
                await interaction.editReply({ content: errorMessage });
            } else {
                await interaction.reply({ content: errorMessage, ephemeral: true });
            }
        }
    }
};