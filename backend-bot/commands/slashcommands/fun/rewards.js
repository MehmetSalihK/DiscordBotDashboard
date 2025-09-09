// commands/slashcommands/fun/rewards.js
// Commande slash pour afficher les récompenses de rôles disponibles

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const LevelReward = require('../../../models/LevelReward');
const UserXP = require('../../../models/UserXP');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('rewards')
        .setDescription('Afficher les récompenses de rôles disponibles selon les niveaux')
        .setDMPermission(false)
        .addUserOption(option =>
            option
                .setName('user')
                .setDescription('Utilisateur dont afficher les récompenses (optionnel)')
                .setRequired(false)
        ),
    
    async execute(interaction) {
        try {
            // Déterminer l'utilisateur cible
            const targetUser = interaction.options.getUser('user') || interaction.user;
            const targetMember = await interaction.guild.members.fetch(targetUser.id);
            
            // Récupérer les données XP de l'utilisateur
            const userXP = await UserXP.getOrCreateUser(interaction.guild.id, targetUser.id);
            const currentLevel = UserXP.calculateLevel(userXP.xp);
            
            // Récupérer toutes les récompenses actives du serveur
            const allRewards = await LevelReward.getActiveRewards(interaction.guild.id);
            
            if (allRewards.length === 0) {
                return interaction.reply({
                    embeds: [new EmbedBuilder()
                        .setColor('#ffa726')
                        .setTitle('📋 Aucune récompense')
                        .setDescription('Aucune récompense de niveau n\'est configurée sur ce serveur.')
                        .addFields({
                            name: 'Information',
                            value: 'Les administrateurs peuvent configurer des récompenses avec la commande `/levelrewards`.'
                        })
                    ],
                    ephemeral: true
                });
            }
            
            // Séparer les récompenses obtenues et à venir
            const obtainedRewards = allRewards.filter(reward => reward.level <= currentLevel);
            const upcomingRewards = allRewards.filter(reward => reward.level > currentLevel);
            
            const embed = new EmbedBuilder()
                .setColor('#2196F3')
                .setTitle('🏆 Récompenses de niveau')
                .setDescription(`Récompenses pour ${targetUser === interaction.user ? 'vous' : targetUser.username}`)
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
                    const role = interaction.guild.roles.cache.get(reward.roleId);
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
                    const role = interaction.guild.roles.cache.get(reward.roleId);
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
            
            // Ajouter une barre de progression visuelle pour la prochaine récompense
            if (upcomingRewards.length > 0) {
                const nextReward = upcomingRewards[0];
                const currentXP = userXP.xp;
                const previousLevelXP = currentLevel > 0 ? UserXP.getXPForLevel(currentLevel) : 0;
                const nextLevelXP = UserXP.getXPForLevel(nextReward.level);
                const progress = Math.max(0, Math.min(1, (currentXP - previousLevelXP) / (nextLevelXP - previousLevelXP)));
                
                const barLength = 20;
                const filledLength = Math.round(barLength * progress);
                const emptyLength = barLength - filledLength;
                const progressBar = '█'.repeat(filledLength) + '░'.repeat(emptyLength);
                
                embed.addFields({
                    name: '📊 Progression vers la prochaine récompense',
                    value: `\`${progressBar}\` ${Math.round(progress * 100)}%`,
                    inline: false
                });
            }
            
            await interaction.reply({ embeds: [embed] });
            
        } catch (error) {
            console.error('Erreur dans rewards slash:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#ff6b6b')
                .setTitle('❌ Erreur')
                .setDescription('Une erreur est survenue lors de l\'affichage des récompenses.');
            
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
            } else {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        }
    }
};