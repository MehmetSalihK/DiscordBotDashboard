// commands/prefix/admin/unban.js
// Commande pour débannir un utilisateur du serveur

const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ModerationLog = require('../../../models/ModerationLog');

module.exports = {
    name: 'unban',
    description: 'Débannit un utilisateur du serveur par son ID',
    usage: 'unban <ID_utilisateur> [raison]',
    permissions: [PermissionFlagsBits.BanMembers],
    category: 'Administration',
    aliases: ['debannir'],

    /**
     * Exécution de la commande unban (commande préfixe)
     * @param {Object} param0 - Paramètres de la commande
     * @param {Message} param0.message - Le message de la commande
     * @param {Array} param0.args - Les arguments de la commande
     * @param {Client} param0.client - Le client Discord
     */
    async execute({ message, args, client }) {
        try {
            // Vérifier les permissions du bot
            if (!message.guild.members.me.permissions.has(PermissionFlagsBits.BanMembers)) {
                return message.reply('❌ Je n\'ai pas la permission de débannir des membres.');
            }

            // Vérifier si un ID utilisateur a été fourni
            if (args.length === 0) {
                return message.reply('❌ Vous devez fournir l\'ID de l\'utilisateur à débannir.\n' +
                    `**Usage:** \`${message.content.split(' ')[0]} <ID_utilisateur> [raison]\``);
            }

            const userId = args[0];
            const reason = args.slice(1).join(' ') || 'Aucune raison spécifiée';

            // Vérifier si l'ID est valide (format Discord)
            if (!/^\d{17,19}$/.test(userId)) {
                return message.reply('❌ L\'ID utilisateur fourni n\'est pas valide. Il doit contenir entre 17 et 19 chiffres.');
            }

            // Vérifier si l'utilisateur est banni
            let banInfo;
            try {
                banInfo = await message.guild.bans.fetch(userId);
            } catch (error) {
                return message.reply('❌ Cet utilisateur n\'est pas banni ou l\'ID est incorrect.');
            }

            // Récupérer les informations de l'utilisateur banni
            const bannedUser = banInfo.user;

            // Vérifications de sécurité
            if (bannedUser.id === message.author.id) {
                return message.reply('❌ Vous ne pouvez pas vous débannir vous-même.');
            }

            if (bannedUser.id === client.user.id) {
                return message.reply('❌ Je ne peux pas me débannir moi-même.');
            }

            const fullReason = `Débanni par ${message.author.tag} | ${reason}`;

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
                    iconURL: message.guild.iconURL({ dynamic: true })
                });

            const confirmMessage = await message.reply({ embeds: [confirmEmbed] });
            
            // Ajouter les réactions
            await confirmMessage.react('✅');
            await confirmMessage.react('❌');

            // Créer un collecteur de réactions
            const filter = (reaction, user) => {
                return ['✅', '❌'].includes(reaction.emoji.name) && user.id === message.author.id;
            };

            const collector = confirmMessage.createReactionCollector({ filter, time: 30000, max: 1 });

            collector.on('collect', async (reaction) => {
                if (reaction.emoji.name === '✅') {
                    try {
                        // Débannir l'utilisateur
                        await message.guild.members.unban(userId, fullReason);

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
                                    value: message.author.tag,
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
                                iconURL: message.guild.iconURL({ dynamic: true })
                            });

                        await confirmMessage.edit({ embeds: [successEmbed] });
                        await confirmMessage.reactions.removeAll();

                        // Essayer d'envoyer un message privé à l'utilisateur
                        try {
                            const dmEmbed = new EmbedBuilder()
                                .setColor('#00ff00')
                                .setTitle('🔓 Vous avez été débanni')
                                .setDescription(`Vous avez été débanni du serveur **${message.guild.name}**.`)
                                .addFields(
                                    {
                                        name: '📝 Raison',
                                        value: reason,
                                        inline: false
                                    },
                                    {
                                        name: '👮 Modérateur',
                                        value: message.author.tag,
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
                                    text: message.guild.name,
                                    iconURL: message.guild.iconURL({ dynamic: true })
                                });

                            await bannedUser.send({ embeds: [dmEmbed] });
                        } catch (error) {
                            // L'utilisateur a probablement désactivé les DM
                            console.log(`Impossible d'envoyer un DM à ${bannedUser.tag}`);
                        }

                        // Enregistrer dans les logs de modération
                        try {
                            const moderationLog = new ModerationLog({
                                guildId: message.guild.id,
                                action: 'UNBAN',
                                targetUserId: bannedUser.id,
                                targetUserTag: bannedUser.tag,
                                moderatorId: message.author.id,
                                moderatorTag: message.author.tag,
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

                        await confirmMessage.edit({ embeds: [errorEmbed] });
                        await confirmMessage.reactions.removeAll();
                    }
                } else if (reaction.emoji.name === '❌') {
                    const cancelEmbed = new EmbedBuilder()
                        .setColor('#ffa500')
                        .setTitle('❌ Débannissement annulé')
                        .setDescription('Le débannissement a été annulé.')
                        .setTimestamp();

                    await confirmMessage.edit({ embeds: [cancelEmbed] });
                    await confirmMessage.reactions.removeAll();
                }
            });

            collector.on('end', async (collected) => {
                if (collected.size === 0) {
                    const timeoutEmbed = new EmbedBuilder()
                        .setColor('#808080')
                        .setTitle('⏰ Temps écoulé')
                        .setDescription('Le débannissement a été annulé (temps d\'attente dépassé).')
                        .setTimestamp();

                    await confirmMessage.edit({ embeds: [timeoutEmbed] });
                    await confirmMessage.reactions.removeAll();
                }
            });

        } catch (error) {
            console.error('[UNBAN COMMAND ERROR]', error);
            await message.reply('❌ Une erreur est survenue lors de l\'exécution de la commande.');
        }
    }
};