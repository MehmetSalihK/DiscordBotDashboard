// commands/prefix/moderateur/kick.js
// Commande préfixe pour expulser un utilisateur du serveur

const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ModerationLog = require('../../../models/ModerationLog');

module.exports = {
    name: 'kick',
    description: 'Expulse un utilisateur du serveur',
    usage: 'kick <@utilisateur|ID> [raison]',
    permissions: [PermissionFlagsBits.KickMembers],
    category: 'Modération',
    aliases: ['expulser', 'virer'],
    cooldown: 3,

    /**
     * Exécution de la commande kick (commande préfixe)
     * @param {Message} message - Le message de la commande
     * @param {Array} args - Les arguments de la commande
     * @param {Client} client - Le client Discord
     */
    async execute(message, args, client) {
        try {
            // Vérification des permissions du membre
            if (!message.member.permissions.has(PermissionFlagsBits.KickMembers)) {
                const noPermEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Permission refusée')
                    .setDescription('Vous n\'avez pas la permission d\'expulser des membres.')
                    .setTimestamp();
                
                return message.reply({ embeds: [noPermEmbed] });
            }

            // Vérification des permissions du bot
            if (!message.guild.members.me.permissions.has(PermissionFlagsBits.KickMembers)) {
                const botNoPermEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Permission manquante')
                    .setDescription('Je n\'ai pas la permission d\'expulser des membres.')
                    .setTimestamp();
                
                return message.reply({ embeds: [botNoPermEmbed] });
            }

            // Vérification des arguments
            if (!args[0]) {
                const usageEmbed = new EmbedBuilder()
                    .setColor('#ffa500')
                    .setTitle('📝 Utilisation incorrecte')
                    .setDescription('Vous devez mentionner un utilisateur à expulser.')
                    .addFields({
                        name: '💡 Utilisation',
                        value: `\`${message.guild.prefix || '!'}kick <@utilisateur|ID> [raison]\``,
                        inline: false
                    })
                    .setTimestamp();
                
                return message.reply({ embeds: [usageEmbed] });
            }

            // Récupération de l'utilisateur cible
            let targetUser;
            const userMention = args[0].match(/^<@!?(\d+)>$/);
            
            if (userMention) {
                targetUser = await message.guild.members.fetch(userMention[1]).catch(() => null);
            } else if (/^\d+$/.test(args[0])) {
                targetUser = await message.guild.members.fetch(args[0]).catch(() => null);
            }

            if (!targetUser) {
                const notFoundEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Utilisateur introuvable')
                    .setDescription('L\'utilisateur spécifié est introuvable ou n\'est pas membre du serveur.')
                    .setTimestamp();
                
                return message.reply({ embeds: [notFoundEmbed] });
            }

            // Vérifications de sécurité
            if (targetUser.id === message.author.id) {
                const selfKickEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Action impossible')
                    .setDescription('Vous ne pouvez pas vous expulser vous-même.')
                    .setTimestamp();
                
                return message.reply({ embeds: [selfKickEmbed] });
            }

            if (targetUser.id === client.user.id) {
                const botKickEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Action impossible')
                    .setDescription('Je ne peux pas m\'expulser moi-même.')
                    .setTimestamp();
                
                return message.reply({ embeds: [botKickEmbed] });
            }

            if (targetUser.roles.highest.position >= message.member.roles.highest.position) {
                const hierarchyEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Hiérarchie insuffisante')
                    .setDescription('Vous ne pouvez pas expulser un membre ayant un rôle égal ou supérieur au vôtre.')
                    .setTimestamp();
                
                return message.reply({ embeds: [hierarchyEmbed] });
            }

            if (!targetUser.kickable) {
                const notKickableEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Expulsion impossible')
                    .setDescription('Je ne peux pas expulser ce membre (rôle trop élevé ou permissions insuffisantes).')
                    .setTimestamp();
                
                return message.reply({ embeds: [notKickableEmbed] });
            }

            // Récupération de la raison
            const reason = args.slice(1).join(' ') || 'Aucune raison spécifiée';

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
                    iconURL: message.author.displayAvatarURL({ dynamic: true })
                })
                .setTimestamp();

            const confirmMessage = await message.reply({ embeds: [confirmEmbed] });
            await confirmMessage.react('✅');
            await confirmMessage.react('❌');

            // Collecteur de réactions
            const filter = (reaction, user) => {
                return ['✅', '❌'].includes(reaction.emoji.name) && user.id === message.author.id;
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
                                .setDescription(`Vous avez été expulsé du serveur **${message.guild.name}**.`)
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
                                .setTimestamp();

                            await targetUser.send({ embeds: [dmEmbed] });
                        } catch (dmError) {
                            console.log(`[KICK] Impossible d'envoyer un MP à ${targetUser.user.tag}:`, dmError.message);
                        }

                        // Expulsion du membre
                        await targetUser.kick(reason);

                        // Enregistrement dans les logs de modération
                        try {
                            const moderationLog = new ModerationLog({
                                guildId: message.guild.id,
                                userId: targetUser.id,
                                moderatorId: message.author.id,
                                action: 'KICK',
                                reason: reason,
                                timestamp: new Date()
                            });
                            await moderationLog.save();
                        } catch (logError) {
                            console.error('[KICK] Erreur lors de l\'enregistrement du log:', logError);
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
                                    value: message.author.tag,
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

                        await confirmMessage.edit({ embeds: [successEmbed] });
                        await confirmMessage.reactions.removeAll().catch(() => {});

                        // Log dans la console
                        console.log(`[KICK PREFIX] ${targetUser.user.tag} expulsé par ${message.author.tag} sur ${message.guild.name}. Raison: ${reason}`);

                    } catch (kickError) {
                        console.error('[KICK PREFIX ERROR]', kickError);
                        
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

                        await confirmMessage.edit({ embeds: [errorEmbed] });
                        await confirmMessage.reactions.removeAll().catch(() => {});
                    }
                } else {
                    // Annulation
                    const cancelEmbed = new EmbedBuilder()
                        .setColor('#6c757d')
                        .setTitle('❌ Expulsion annulée')
                        .setDescription('L\'expulsion a été annulée.')
                        .setTimestamp();

                    await confirmMessage.edit({ embeds: [cancelEmbed] });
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

                    await confirmMessage.edit({ embeds: [timeoutEmbed] });
                    await confirmMessage.reactions.removeAll().catch(() => {});
                }
            });

        } catch (error) {
            console.error('[KICK PREFIX COMMAND ERROR]', error);
            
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

            await message.reply({ embeds: [errorEmbed] });
        }
    }
};