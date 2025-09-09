// commands/prefix/moderateur/mute.js
// Commande préfixe pour mute (timeout) un utilisateur

const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ModerationLog = require('../../../models/ModerationLog');

module.exports = {
    name: 'mute',
    description: 'Met un utilisateur en timeout (mute)',
    usage: 'mute <@utilisateur|ID> [durée] [raison]',
    permissions: [PermissionFlagsBits.ModerateMembers],
    category: 'Modération',
    aliases: ['timeout', 'silence'],
    cooldown: 3,

    /**
     * Exécution de la commande mute (commande préfixe)
     * @param {Message} message - Le message de la commande
     * @param {Array} args - Les arguments de la commande
     * @param {Client} client - Le client Discord
     */
    async execute(message, args, client) {
        try {
            // Vérification des permissions de l'utilisateur
            if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
                const noPermEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Permission manquante')
                    .setDescription('Vous n\'avez pas la permission de modérer les membres.')
                    .setTimestamp();
                
                return message.reply({ embeds: [noPermEmbed] });
            }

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
            if (args.length < 1) {
                const usageEmbed = new EmbedBuilder()
                    .setColor('#ffa500')
                    .setTitle('📖 Utilisation de la commande')
                    .setDescription('**Usage:** `mute <@utilisateur|ID> [durée] [raison]`')
                    .addFields(
                        {
                            name: '📝 Exemples',
                            value: '`mute @utilisateur 10m Spam`\n`mute 123456789 1h Comportement inapproprié`\n`mute @utilisateur 30s`',
                            inline: false
                        },
                        {
                            name: '⏰ Durées acceptées',
                            value: '`s` = secondes, `m` = minutes, `h` = heures, `d` = jours\nDurée par défaut: 10 minutes',
                            inline: false
                        }
                    )
                    .setTimestamp();
                
                return message.reply({ embeds: [usageEmbed] });
            }

            // Récupération de l'utilisateur cible
            const targetUser = message.mentions.members.first() || 
                              message.guild.members.cache.get(args[0]) || 
                              await message.guild.members.fetch(args[0]).catch(() => null);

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
                const selfMuteEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Action impossible')
                    .setDescription('Vous ne pouvez pas vous mute vous-même.')
                    .setTimestamp();
                
                return message.reply({ embeds: [selfMuteEmbed] });
            }

            if (targetUser.id === client.user.id) {
                const botMuteEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Action impossible')
                    .setDescription('Je ne peux pas me mute moi-même.')
                    .setTimestamp();
                
                return message.reply({ embeds: [botMuteEmbed] });
            }

            if (targetUser.roles.highest.position >= message.member.roles.highest.position) {
                const hierarchyEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Hiérarchie insuffisante')
                    .setDescription('Vous ne pouvez pas mute un membre ayant un rôle égal ou supérieur au vôtre.')
                    .setTimestamp();
                
                return message.reply({ embeds: [hierarchyEmbed] });
            }

            if (!targetUser.moderatable) {
                const notModeratableEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Mute impossible')
                    .setDescription('Je ne peux pas mute ce membre (rôle trop élevé ou permissions insuffisantes).')
                    .setTimestamp();
                
                return message.reply({ embeds: [notModeratableEmbed] });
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
                
                return message.reply({ embeds: [alreadyMutedEmbed] });
            }

            // Parsing de la durée
            let duration = '10m'; // Durée par défaut
            let reason = 'Aucune raison spécifiée';

            if (args[1]) {
                // Vérifier si le deuxième argument est une durée
                const durationRegex = /^(\d+)([smhd])$/i;
                if (durationRegex.test(args[1])) {
                    duration = args[1];
                    reason = args.slice(2).join(' ') || reason;
                } else {
                    // Le deuxième argument est la raison
                    reason = args.slice(1).join(' ');
                }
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
                
                return message.reply({ embeds: [invalidDurationEmbed] });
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
                                .setTitle('🔇 Vous avez été mute')
                                .setDescription(`Vous avez été mis en timeout sur le serveur **${message.guild.name}**.`)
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
                                        value: message.author.tag,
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
                            console.log(`[MUTE PREFIX] Impossible d'envoyer un MP à ${targetUser.user.tag}:`, dmError.message);
                        }

                        // Application du timeout
                        await targetUser.timeout(durationMs, reason);

                        // Enregistrement dans les logs de modération
                        try {
                            const moderationLog = new ModerationLog({
                                guildId: message.guild.id,
                                userId: targetUser.id,
                                moderatorId: message.author.id,
                                action: 'MUTE',
                                reason: reason,
                                duration: durationMs,
                                timestamp: new Date()
                            });
                            await moderationLog.save();
                        } catch (logError) {
                            console.error('[MUTE PREFIX] Erreur lors de l\'enregistrement du log:', logError);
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
                                    value: message.author.tag,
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

                        await confirmMessage.edit({ embeds: [successEmbed] });
                        await confirmMessage.reactions.removeAll().catch(() => {});

                        // Log dans la console
                        console.log(`[MUTE PREFIX] ${targetUser.user.tag} mute par ${message.author.tag} sur ${message.guild.name}. Durée: ${formatDuration(durationMs)}, Raison: ${reason}`);

                    } catch (muteError) {
                        console.error('[MUTE PREFIX ERROR]', muteError);
                        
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

                        await confirmMessage.edit({ embeds: [errorEmbed] });
                        await confirmMessage.reactions.removeAll().catch(() => {});
                    }
                } else {
                    // Annulation
                    const cancelEmbed = new EmbedBuilder()
                        .setColor('#6c757d')
                        .setTitle('❌ Mute annulé')
                        .setDescription('Le mute a été annulé.')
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
                        .setDescription('La confirmation de mute a expiré.')
                        .setTimestamp();

                    await confirmMessage.edit({ embeds: [timeoutEmbed] });
                    await confirmMessage.reactions.removeAll().catch(() => {});
                }
            });

        } catch (error) {
            console.error('[MUTE PREFIX COMMAND ERROR]', error);
            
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