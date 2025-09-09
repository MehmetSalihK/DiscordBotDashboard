// commands/prefix/moderateur/unmute.js
// Commande préfixe pour retirer le mute (timeout) d'un utilisateur

const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ModerationLog = require('../../../models/ModerationLog');

module.exports = {
    name: 'unmute',
    description: 'Retire le timeout (unmute) d\'un utilisateur',
    usage: 'unmute <@utilisateur|ID> [raison]',
    permissions: [PermissionFlagsBits.ModerateMembers],
    category: 'Modération',
    aliases: ['untimeout', 'démute'],
    cooldown: 3,

    /**
     * Exécution de la commande unmute (commande préfixe)
     * @param {Message} message - Le message de la commande
     * @param {Array} args - Les arguments de la commande
     * @param {Client} client - Le client Discord
     */
    async execute(message, args, client) {
        try {
            // Vérification des permissions du bot
            if (!message.guild.members.me.permissions.has(PermissionFlagsBits.ModerateMembers)) {
                const botNoPermEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Permission manquante')
                    .setDescription('Je n\'ai pas la permission de modérer les membres.')
                    .setTimestamp();
                
                return message.reply({ embeds: [botNoPermEmbed] });
            }

            // Vérification des arguments
            if (!args[0]) {
                const noArgsEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Arguments manquants')
                    .setDescription('Vous devez spécifier un utilisateur à unmute.')
                    .addFields({
                        name: '📖 Usage',
                        value: `\`${message.client.config.prefix}unmute <@utilisateur|ID> [raison]\``,
                        inline: false
                    })
                    .setTimestamp();
                
                return message.reply({ embeds: [noArgsEmbed] });
            }

            // Récupération de l'utilisateur cible
            let targetUser;
            const userMention = args[0].match(/^<@!?(\d+)>$/);
            
            if (userMention) {
                // Si c'est une mention
                targetUser = await message.guild.members.fetch(userMention[1]).catch(() => null);
            } else if (/^\d+$/.test(args[0])) {
                // Si c'est un ID
                targetUser = await message.guild.members.fetch(args[0]).catch(() => null);
            }

            if (!targetUser) {
                const notFoundEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Utilisateur introuvable')
                    .setDescription('L\'utilisateur spécifié est introuvable ou n\'est pas membre du serveur.')
                    .addFields({
                        name: '💡 Astuce',
                        value: 'Utilisez une mention (@utilisateur) ou l\'ID de l\'utilisateur.',
                        inline: false
                    })
                    .setTimestamp();
                
                return message.reply({ embeds: [notFoundEmbed] });
            }

            // Récupération de la raison
            const reason = args.slice(1).join(' ') || 'Aucune raison spécifiée';

            // Vérifications de sécurité
            if (targetUser.id === message.author.id) {
                const selfUnmuteEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Action impossible')
                    .setDescription('Vous ne pouvez pas vous unmute vous-même.')
                    .setTimestamp();
                
                return message.reply({ embeds: [selfUnmuteEmbed] });
            }

            if (targetUser.id === client.user.id) {
                const botUnmuteEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Action impossible')
                    .setDescription('Je ne peux pas me unmute moi-même.')
                    .setTimestamp();
                
                return message.reply({ embeds: [botUnmuteEmbed] });
            }

            if (targetUser.roles.highest.position >= message.member.roles.highest.position) {
                const hierarchyEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Hiérarchie insuffisante')
                    .setDescription('Vous ne pouvez pas unmute un membre ayant un rôle égal ou supérieur au vôtre.')
                    .setTimestamp();
                
                return message.reply({ embeds: [hierarchyEmbed] });
            }

            if (!targetUser.moderatable) {
                const notModeratableEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Unmute impossible')
                    .setDescription('Je ne peux pas unmute ce membre (rôle trop élevé ou permissions insuffisantes).')
                    .setTimestamp();
                
                return message.reply({ embeds: [notModeratableEmbed] });
            }

            // Vérification si l'utilisateur est mute
            if (!targetUser.communicationDisabledUntil || targetUser.communicationDisabledUntil <= Date.now()) {
                const notMutedEmbed = new EmbedBuilder()
                    .setColor('#ffa500')
                    .setTitle('⚠️ Utilisateur non mute')
                    .setDescription(`**${targetUser.user.tag}** n'est pas en timeout.`)
                    .setTimestamp();
                
                return message.reply({ embeds: [notMutedEmbed] });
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
                                .setColor('#00ff00')
                                .setTitle('🔊 Votre timeout a été retiré')
                                .setDescription(`Votre timeout a été retiré sur le serveur **${message.guild.name}**.`)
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
                            console.log(`[UNMUTE PREFIX] Impossible d'envoyer un MP à ${targetUser.user.tag}:`, dmError.message);
                        }

                        // Retrait du timeout
                        await targetUser.timeout(null, reason);

                        // Enregistrement dans les logs de modération
                        try {
                            const moderationLog = new ModerationLog({
                                guildId: message.guild.id,
                                userId: targetUser.id,
                                moderatorId: message.author.id,
                                action: 'UNMUTE',
                                reason: reason,
                                timestamp: new Date()
                            });
                            await moderationLog.save();
                        } catch (logError) {
                            console.error('[UNMUTE PREFIX] Erreur lors de l\'enregistrement du log:', logError);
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
                                    value: message.author.tag,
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

                        await confirmMessage.edit({ embeds: [successEmbed] });
                        await confirmMessage.reactions.removeAll().catch(() => {});

                        // Log dans la console
                        console.log(`[UNMUTE PREFIX] ${targetUser.user.tag} unmute par ${message.author.tag} sur ${message.guild.name}. Raison: ${reason}`);

                    } catch (unmuteError) {
                        console.error('[UNMUTE PREFIX ERROR]', unmuteError);
                        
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

                        await confirmMessage.edit({ embeds: [errorEmbed] });
                        await confirmMessage.reactions.removeAll().catch(() => {});
                    }
                } else {
                    // Annulation
                    const cancelEmbed = new EmbedBuilder()
                        .setColor('#6c757d')
                        .setTitle('❌ Unmute annulé')
                        .setDescription('L\'unmute a été annulé.')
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
                        .setDescription('La confirmation d\'unmute a expiré.')
                        .setTimestamp();

                    await confirmMessage.edit({ embeds: [timeoutEmbed] });
                    await confirmMessage.reactions.removeAll().catch(() => {});
                }
            });

        } catch (error) {
            console.error('[UNMUTE PREFIX COMMAND ERROR]', error);
            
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