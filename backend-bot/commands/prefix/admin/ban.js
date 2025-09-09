// commands/prefix/admin/ban.js
// Commande pour bannir un utilisateur du serveur

const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ModerationLog = require('../../../models/ModerationLog');

module.exports = {
    name: 'ban',
    description: 'Bannit un utilisateur du serveur',
    usage: 'ban <@utilisateur|ID> [raison]',
    permissions: [PermissionFlagsBits.BanMembers],
    category: 'Administration',
    aliases: ['bannir'],

    /**
     * Exécution de la commande ban (commande préfixe)
     * @param {Object} param0 - Paramètres de la commande
     * @param {Message} param0.message - Le message de la commande
     * @param {Array} param0.args - Les arguments de la commande
     * @param {Client} param0.client - Le client Discord
     */
    async execute({ message, args, client }) {
        try {
            // Vérifier les permissions du bot
            if (!message.guild.members.me.permissions.has(PermissionFlagsBits.BanMembers)) {
                return message.reply('❌ Je n\'ai pas la permission de bannir des membres.');
            }

            // Vérifier si un utilisateur a été mentionné
            if (args.length === 0) {
                return message.reply('❌ Vous devez mentionner un utilisateur ou fournir son ID.\n' +
                    `**Usage:** \`${message.content.split(' ')[0]} <@utilisateur|ID> [raison]\``);
            }

            // Récupérer l'utilisateur à bannir
            let targetUser;
            const userInput = args[0];
            
            // Essayer de résoudre l'utilisateur (mention ou ID)
            try {
                const userId = userInput.replace(/[<@!>]/g, '');
                targetUser = await client.users.fetch(userId);
            } catch (error) {
                return message.reply('❌ Utilisateur introuvable. Vérifiez l\'ID ou la mention.');
            }

            // Vérifier si l'utilisateur est déjà banni
            try {
                const banInfo = await message.guild.bans.fetch(targetUser.id);
                if (banInfo) {
                    return message.reply('❌ Cet utilisateur est déjà banni du serveur.');
                }
            } catch (error) {
                // L'utilisateur n'est pas banni, on peut continuer
            }

            // Récupérer le membre s'il est encore sur le serveur
            const targetMember = message.guild.members.cache.get(targetUser.id);

            // Vérifications de sécurité
            if (targetUser.id === message.author.id) {
                return message.reply('❌ Vous ne pouvez pas vous bannir vous-même.');
            }

            if (targetUser.id === client.user.id) {
                return message.reply('❌ Je ne peux pas me bannir moi-même.');
            }

            if (targetMember) {
                // Vérifier la hiérarchie des rôles
                if (targetMember.roles.highest.position >= message.member.roles.highest.position) {
                    return message.reply('❌ Vous ne pouvez pas bannir un membre ayant un rôle égal ou supérieur au vôtre.');
                }

                if (targetMember.roles.highest.position >= message.guild.members.me.roles.highest.position) {
                    return message.reply('❌ Je ne peux pas bannir un membre ayant un rôle égal ou supérieur au mien.');
                }

                // Vérifier si le membre a la permission de bannir (protection admin)
                if (targetMember.permissions.has(PermissionFlagsBits.BanMembers)) {
                    return message.reply('❌ Je ne peux pas bannir un membre ayant des permissions d\'administration.');
                }
            }

            // Récupérer la raison du bannissement
            const reason = args.slice(1).join(' ') || 'Aucune raison spécifiée';
            const fullReason = `Banni par ${message.author.tag} | ${reason}`;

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
                        // Essayer d'envoyer un message privé à l'utilisateur avant le ban
                        if (targetMember) {
                            try {
                                const dmEmbed = new EmbedBuilder()
                                    .setColor('#ff0000')
                                    .setTitle('🔨 Vous avez été banni')
                                    .setDescription(`Vous avez été banni du serveur **${message.guild.name}**.`)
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

                                await targetUser.send({ embeds: [dmEmbed] });
                            } catch (error) {
                                // L'utilisateur a probablement désactivé les DM
                                console.log(`Impossible d'envoyer un DM à ${targetUser.tag}`);
                            }
                        }

                        // Bannir l'utilisateur
                        await message.guild.members.ban(targetUser.id, {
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
                                    value: message.author.tag,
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
                                iconURL: message.guild.iconURL({ dynamic: true })
                            });

                        await confirmMessage.edit({ embeds: [successEmbed] });
                        await confirmMessage.reactions.removeAll();

                        // Enregistrer dans les logs de modération
                        try {
                            const moderationLog = new ModerationLog({
                                guildId: message.guild.id,
                                action: 'BAN',
                                targetUserId: targetUser.id,
                                targetUserTag: targetUser.tag,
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

                        await confirmMessage.edit({ embeds: [errorEmbed] });
                        await confirmMessage.reactions.removeAll();
                    }
                } else if (reaction.emoji.name === '❌') {
                    const cancelEmbed = new EmbedBuilder()
                        .setColor('#ffa500')
                        .setTitle('❌ Bannissement annulé')
                        .setDescription('Le bannissement a été annulé.')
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
                        .setDescription('Le bannissement a été annulé (temps d\'attente dépassé).')
                        .setTimestamp();

                    await confirmMessage.edit({ embeds: [timeoutEmbed] });
                    await confirmMessage.reactions.removeAll();
                }
            });

        } catch (error) {
            console.error('[BAN COMMAND ERROR]', error);
            await message.reply('❌ Une erreur est survenue lors de l\'exécution de la commande.');
        }
    }
};