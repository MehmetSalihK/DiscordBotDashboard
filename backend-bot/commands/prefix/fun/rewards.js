// commands/prefix/fun/rewards.js
// Commande pour afficher les récompenses de rôles disponibles

const { EmbedBuilder } = require('discord.js');
const LevelReward = require('../../../models/LevelReward');
const UserXP = require('../../../models/UserXP');

module.exports = {
    name: 'rewards',
    aliases: ['recompenses', 'roles'],
    description: 'Afficher les récompenses de rôles disponibles selon les niveaux',
    usage: 'rewards [utilisateur]',
    category: 'fun',
    guildOnly: true,
    
    /**
     * Exécute la commande rewards
     * @param {Object} params - Paramètres de la commande
     * @param {Client} params.client - Le client Discord
     * @param {Message} params.message - Le message de la commande
     * @param {Array} params.args - Les arguments de la commande
     * @param {Object} params.guildConf - Configuration du serveur
     * @param {String} params.prefix - Le préfixe utilisé
     */
    async execute({ client, message, args, guildConf, prefix }) {
        try {
            // Déterminer l'utilisateur cible
            let targetUser = message.author;
            let targetMember = message.member;
            
            if (args[0]) {
                // Rechercher l'utilisateur mentionné ou par nom
                targetMember = message.mentions.members.first() ||
                    message.guild.members.cache.find(member => 
                        member.user.username.toLowerCase().includes(args[0].toLowerCase()) ||
                        member.displayName.toLowerCase().includes(args[0].toLowerCase())
                    );
                
                if (!targetMember) {
                    return message.reply({
                        embeds: [new EmbedBuilder()
                            .setColor('#ff6b6b')
                            .setTitle('❌ Utilisateur introuvable')
                            .setDescription('Impossible de trouver cet utilisateur sur le serveur.')
                        ]
                    });
                }
                
                targetUser = targetMember.user;
            }
            
            // Récupérer les données XP de l'utilisateur
            const userXP = await UserXP.getOrCreateUser(message.guild.id, targetUser.id);
            const currentLevel = UserXP.calculateLevel(userXP.xp);
            
            // Récupérer toutes les récompenses actives du serveur
            const allRewards = await LevelReward.getActiveRewards(message.guild.id);
            
            if (allRewards.length === 0) {
                return message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor('#ffa726')
                        .setTitle('📋 Aucune récompense')
                        .setDescription('Aucune récompense de niveau n\'est configurée sur ce serveur.')
                        .addFields({
                            name: 'Information',
                            value: 'Les administrateurs peuvent configurer des récompenses avec la commande `levelrewards`.'
                        })
                    ]
                });
            }
            
            // Séparer les récompenses obtenues et à venir
            const obtainedRewards = allRewards.filter(reward => reward.level <= currentLevel);
            const upcomingRewards = allRewards.filter(reward => reward.level > currentLevel);
            
            const embed = new EmbedBuilder()
                .setColor('#2196F3')
                .setTitle('🏆 Récompenses de niveau')
                .setDescription(`Récompenses pour ${targetUser === message.author ? 'vous' : targetUser.username}`)
                .addFields({
                    name: '📊 Niveau actuel',
                    value: `**${currentLevel}** (${userXP.xp} XP)`,
                    inline: true
                })
                .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                .setTimestamp();
            
            // Ajouter les récompenses obtenues
            if (obtainedRewards.length > 0) {
                const obtainedText = obtainedRewards.map(reward => {
                    const role = message.guild.roles.cache.get(reward.roleId);
                    const roleDisplay = role ? role.toString() : `~~${reward.roleName}~~ (supprimé)`;
                    const hasRole = targetMember.roles.cache.has(reward.roleId) ? '✅' : '❌';
                    return `${hasRole} **Niveau ${reward.level}** - ${roleDisplay}`;
                }).join('\n');
                
                embed.addFields({
                    name: '✅ Récompenses obtenues',
                    value: obtainedText.length > 1024 ? obtainedText.substring(0, 1021) + '...' : obtainedText,
                    inline: false
                });
            }
            
            // Ajouter les prochaines récompenses (max 10)
            if (upcomingRewards.length > 0) {
                const upcomingText = upcomingRewards.slice(0, 10).map(reward => {
                    const role = message.guild.roles.cache.get(reward.roleId);
                    const roleDisplay = role ? role.toString() : `~~${reward.roleName}~~ (supprimé)`;
                    const xpNeeded = UserXP.getXPForLevel(reward.level);
                    const xpRemaining = xpNeeded - userXP.xp;
                    return `🎯 **Niveau ${reward.level}** - ${roleDisplay}\n   ↳ *${xpRemaining > 0 ? `${xpRemaining} XP restants` : 'Disponible !'}*`;
                }).join('\n\n');
                
                embed.addFields({
                    name: '🔮 Prochaines récompenses',
                    value: upcomingText.length > 1024 ? upcomingText.substring(0, 1021) + '...' : upcomingText,
                    inline: false
                });
                
                if (upcomingRewards.length > 10) {
                    embed.setFooter({ 
                        text: `Affichage de 10/${upcomingRewards.length} prochaines récompenses` 
                    });
                }
            }
            
            // Ajouter des statistiques
            const totalRewards = allRewards.length;
            const obtainedCount = obtainedRewards.length;
            const progressPercent = totalRewards > 0 ? Math.round((obtainedCount / totalRewards) * 100) : 0;
            
            embed.addFields({
                name: '📈 Progression',
                value: `${obtainedCount}/${totalRewards} récompenses (${progressPercent}%)`,
                inline: true
            });
            
            // Prochaine récompense
            if (upcomingRewards.length > 0) {
                const nextReward = upcomingRewards[0];
                const xpNeeded = UserXP.getXPForLevel(nextReward.level) - userXP.xp;
                embed.addFields({
                    name: '🎯 Prochaine récompense',
                    value: `Niveau ${nextReward.level} (${xpNeeded} XP)`,
                    inline: true
                });
            }
            
            message.reply({ embeds: [embed] });
            
        } catch (error) {
            console.error('Erreur dans rewards:', error);
            message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#ff6b6b')
                    .setTitle('❌ Erreur')
                    .setDescription('Une erreur est survenue lors de l\'affichage des récompenses.')
                ]
            });
        }
    }
};