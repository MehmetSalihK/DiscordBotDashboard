// commands/prefix/utils/userinfo.js
// Commande pour afficher les informations d'un utilisateur

const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    name: 'userinfo',
    description: 'Affiche les informations détaillées d\'un utilisateur',
    usage: 'userinfo [@utilisateur]',
    permissions: [],
    category: 'Utilitaires',

    /**
     * Exécution de la commande userinfo (commande préfixe)
     * @param {Object} param0 - Paramètres de la commande
     * @param {Message} param0.message - Le message de la commande
     * @param {Array} param0.args - Les arguments de la commande
     */
    async execute({ message, args }) {
        try {
            let targetUser;
            let member;

            if (args.length > 0) {
                // Essayer de résoudre l'utilisateur à partir des arguments
                const userMention = args[0];
                const userId = userMention.replace(/[<@!>]/g, '');
                
                try {
                    targetUser = await message.client.users.fetch(userId);
                    member = message.guild.members.cache.get(targetUser.id);
                } catch (error) {
                    // Si l'ID n'est pas valide, chercher par nom d'utilisateur
                    const searchTerm = args.join(' ').toLowerCase();
                    member = message.guild.members.cache.find(m => 
                        m.user.username.toLowerCase().includes(searchTerm) ||
                        m.displayName.toLowerCase().includes(searchTerm) ||
                        m.user.tag.toLowerCase().includes(searchTerm)
                    );
                    
                    if (member) {
                        targetUser = member.user;
                    } else {
                        return message.reply('❌ Utilisateur introuvable. Vérifiez le nom d\'utilisateur ou la mention.');
                    }
                }
            } else {
                // Aucun argument fourni, utiliser l'auteur du message
                targetUser = message.author;
                member = message.guild.members.cache.get(targetUser.id);
            }

            const embed = await this.createUserInfoEmbed(targetUser, member, message.guild);
            
            await message.channel.send({ embeds: [embed] });
        } catch (error) {
            console.error('[USERINFO COMMAND ERROR]', error);
            await message.reply('❌ Une erreur est survenue lors de la récupération des informations utilisateur.');
        }
    },

    /**
     * Crée l'embed avec les informations de l'utilisateur
     * @param {User} user - L'utilisateur Discord
     * @param {GuildMember} member - Le membre du serveur (peut être null)
     * @param {Guild} guild - Le serveur Discord
     * @returns {EmbedBuilder} L'embed formaté
     */
    async createUserInfoEmbed(user, member, guild) {
        const embed = new EmbedBuilder()
            .setColor(member?.displayHexColor || '#0099ff')
            .setTitle(`👤 Informations utilisateur: ${user.tag}`)
            .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 256 }))
            .addFields(
                {
                    name: '🆔 ID utilisateur',
                    value: user.id,
                    inline: true
                },
                {
                    name: '📅 Compte créé le',
                    value: `<t:${Math.floor(user.createdTimestamp / 1000)}:F>\n<t:${Math.floor(user.createdTimestamp / 1000)}:R>`,
                    inline: true
                },
                {
                    name: '🤖 Type de compte',
                    value: user.bot ? 'Bot' : 'Utilisateur',
                    inline: true
                }
            )
            .setTimestamp()
            .setFooter({
                text: `Informations demandées`,
                iconURL: guild.iconURL({ dynamic: true })
            });

        if (member) {
            // Informations spécifiques au serveur
            const joinPosition = this.getJoinPosition(member, guild);
            const importantPerms = this.getImportantPermissions(member);
            const moderationInfo = this.getModerationInfo(member);

            embed.addFields(
                {
                    name: '📥 Rejoint le serveur le',
                    value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:F>\n<t:${Math.floor(member.joinedTimestamp / 1000)}:R>`,
                    inline: true
                },
                {
                    name: '📊 Position d\'arrivée',
                    value: `#${joinPosition} sur ${guild.memberCount}`,
                    inline: true
                },
                {
                    name: '🎭 Surnom',
                    value: member.nickname || 'Aucun',
                    inline: true
                },
                {
                    name: '🎨 Couleur du rôle',
                    value: member.displayHexColor || 'Aucune',
                    inline: true
                },
                {
                    name: '🔝 Rôle le plus élevé',
                    value: member.roles.highest.name,
                    inline: true
                },
                {
                    name: '📋 Nombre de rôles',
                    value: `${member.roles.cache.size - 1}`, // -1 pour exclure @everyone
                    inline: true
                }
            );

            // Ajouter les rôles (limité à 1024 caractères)
            const roles = member.roles.cache
                .filter(role => role.name !== '@everyone')
                .sort((a, b) => b.position - a.position)
                .map(role => role.toString())
                .join(' ');
            
            if (roles.length > 0) {
                embed.addFields({
                    name: `🎭 Rôles (${member.roles.cache.size - 1})`,
                    value: roles.length > 1024 ? roles.substring(0, 1021) + '...' : roles,
                    inline: false
                });
            }

            // Permissions importantes
            if (importantPerms.length > 0) {
                embed.addFields({
                    name: '🔑 Permissions importantes',
                    value: importantPerms.join('\n'),
                    inline: false
                });
            }

            // Informations de modération
            if (moderationInfo.length > 0) {
                embed.addFields({
                    name: '⚠️ Informations de modération',
                    value: moderationInfo.join('\n'),
                    inline: false
                });
            }

            // Statut de boost
            if (member.premiumSince) {
                embed.addFields({
                    name: '🚀 Boost du serveur',
                    value: `Depuis le <t:${Math.floor(member.premiumSinceTimestamp / 1000)}:F>`,
                    inline: false
                });
            }
        } else {
            embed.addFields({
                name: '❌ Statut du serveur',
                value: 'Cet utilisateur n\'est pas membre de ce serveur',
                inline: false
            });
        }

        return embed;
    },

    /**
     * Calcule la position d'arrivée du membre
     * @param {GuildMember} member - Le membre
     * @param {Guild} guild - Le serveur
     * @returns {number} La position d'arrivée
     */
    getJoinPosition(member, guild) {
        const members = guild.members.cache.filter(m => !m.user.bot);
        const sorted = members.sort((a, b) => a.joinedTimestamp - b.joinedTimestamp);
        return sorted.findIndex(m => m.id === member.id) + 1;
    },

    /**
     * Obtient les permissions importantes du membre
     * @param {GuildMember} member - Le membre
     * @returns {Array} Liste des permissions importantes
     */
    getImportantPermissions(member) {
        const importantPerms = [
            { flag: PermissionFlagsBits.Administrator, name: '👑 Administrateur' },
            { flag: PermissionFlagsBits.ManageGuild, name: '⚙️ Gérer le serveur' },
            { flag: PermissionFlagsBits.ManageRoles, name: '🎭 Gérer les rôles' },
            { flag: PermissionFlagsBits.ManageChannels, name: '📝 Gérer les salons' },
            { flag: PermissionFlagsBits.ManageMessages, name: '🗑️ Gérer les messages' },
            { flag: PermissionFlagsBits.BanMembers, name: '🔨 Bannir des membres' },
            { flag: PermissionFlagsBits.KickMembers, name: '👢 Expulser des membres' },
            { flag: PermissionFlagsBits.ModerateMembers, name: '🔇 Modérer les membres' },
            { flag: PermissionFlagsBits.ManageNicknames, name: '✏️ Gérer les surnoms' },
            { flag: PermissionFlagsBits.MentionEveryone, name: '📢 Mentionner @everyone' }
        ];

        return importantPerms
            .filter(perm => member.permissions.has(perm.flag))
            .map(perm => perm.name);
    },

    /**
     * Obtient les informations de modération
     * @param {GuildMember} member - Le membre
     * @returns {Array} Liste des informations de modération
     */
    getModerationInfo(member) {
        const info = [];

        if (member.isCommunicationDisabled()) {
            const timeoutEnd = Math.floor(member.communicationDisabledUntilTimestamp / 1000);
            info.push(`🔇 En timeout jusqu'au <t:${timeoutEnd}:F>`);
        }

        if (member.permissions.has(PermissionFlagsBits.Administrator)) {
            info.push('👑 Possède les permissions d\'administrateur');
        }

        if (member.roles.cache.some(role => role.permissions.has(PermissionFlagsBits.BanMembers))) {
            info.push('🔨 Peut bannir des membres');
        }

        if (member.roles.cache.some(role => role.permissions.has(PermissionFlagsBits.KickMembers))) {
            info.push('👢 Peut expulser des membres');
        }

        return info;
    }
};