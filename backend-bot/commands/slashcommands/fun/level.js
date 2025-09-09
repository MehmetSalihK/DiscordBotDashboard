// commands/slashcommands/fun/level.js
// Commande slash pour afficher le niveau et l'XP d'un utilisateur

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const UserXP = require('../../../models/UserXP');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('level')
        .setDescription('Affiche le niveau et l\'XP d\'un utilisateur')
        .addUserOption(option =>
            option.setName('utilisateur')
                .setDescription('L\'utilisateur dont vous voulez voir le niveau')
                .setRequired(false)
        ),

    /**
     * Exécution de la commande level (slash command)
     * @param {CommandInteraction} interaction - L'interaction de la commande
     */
    async execute(interaction) {
        try {
            await interaction.deferReply();

            const targetUser = interaction.options.getUser('utilisateur') || interaction.user;
            let member;

            try {
                member = await interaction.guild.members.fetch(targetUser.id);
            } catch (error) {
                return interaction.editReply('❌ Utilisateur introuvable sur ce serveur.');
            }

            // Récupérer les données XP de l'utilisateur
            const userXP = await UserXP.findOne({ 
                guildId: interaction.guild.id, 
                userId: targetUser.id 
            });

            if (!userXP) {
                const noDataEmbed = new EmbedBuilder()
                    .setColor('#ffa500')
                    .setTitle('📊 Niveau et XP')
                    .setDescription(`${targetUser.id === interaction.user.id ? 'Vous n\'avez' : `${targetUser.tag} n'a`} pas encore d'XP sur ce serveur.\n💡 Envoyez des messages ou rejoignez des salons vocaux pour gagner de l'XP !`)
                    .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                    .setTimestamp();

                return interaction.editReply({ embeds: [noDataEmbed] });
            }

            // Calculer le niveau et les statistiques
            const level = this.calculateLevel(userXP.xp);
            const xpForNextLevel = this.getXPForLevel(level + 1);
            const xpForCurrentLevel = this.getXPForLevel(level);
            const progressXP = userXP.xp - xpForCurrentLevel;
            const neededXP = xpForNextLevel - xpForCurrentLevel;
            const progressPercentage = Math.round((progressXP / neededXP) * 100);

            // Calculer la position dans le classement
            const rank = await UserXP.countDocuments({
                guildId: interaction.guild.id,
                xp: { $gt: userXP.xp }
            }) + 1;

            // Créer la barre de progression
            const progressBarLength = 20;
            const filledBars = Math.round((progressXP / neededXP) * progressBarLength);
            const emptyBars = progressBarLength - filledBars;
            const progressBar = '█'.repeat(filledBars) + '░'.repeat(emptyBars);

            // Formatage du temps vocal
            const voiceHours = Math.floor(userXP.timeInVocal / 60);
            const voiceMinutes = userXP.timeInVocal % 60;
            const voiceTimeFormatted = `${voiceHours}h ${voiceMinutes}m`;

            // Création de l'embed
            const levelEmbed = new EmbedBuilder()
                .setColor('#00d4ff')
                .setTitle(`📊 Niveau et XP - ${targetUser.tag}`)
                .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                .addFields(
                    {
                        name: '🏆 Classement',
                        value: `#${rank}`,
                        inline: true
                    },
                    {
                        name: '📈 Niveau',
                        value: `${level}`,
                        inline: true
                    },
                    {
                        name: '✨ XP Total',
                        value: `${userXP.xp.toLocaleString()}`,
                        inline: true
                    },
                    {
                        name: '📊 Progression vers le niveau suivant',
                        value: `\`${progressBar}\` ${progressPercentage}%\n${progressXP.toLocaleString()}/${neededXP.toLocaleString()} XP`,
                        inline: false
                    },
                    {
                        name: '💬 Messages envoyés',
                        value: `${userXP.messagesCount.toLocaleString()}`,
                        inline: true
                    },
                    {
                        name: '🎤 Temps en vocal',
                        value: voiceTimeFormatted,
                        inline: true
                    },
                    {
                        name: '🎯 XP pour le niveau suivant',
                        value: `${(neededXP - progressXP).toLocaleString()} XP`,
                        inline: true
                    }
                )
                .setFooter({
                    text: `Serveur: ${interaction.guild.name}`,
                    iconURL: interaction.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            interaction.editReply({ embeds: [levelEmbed] });

        } catch (error) {
            console.error('[LEVEL COMMAND ERROR]', error);
            interaction.editReply('❌ Une erreur est survenue lors de la récupération des informations de niveau.');
        }
    },

    /**
     * Calcule le niveau basé sur l'XP
     * @param {number} xp - L'XP de l'utilisateur
     * @returns {number} Le niveau calculé
     */
    calculateLevel(xp) {
        // Formule: niveau = floor(sqrt(xp / 100))
        // 100 XP = niveau 1, 400 XP = niveau 2, 900 XP = niveau 3, etc.
        return Math.floor(Math.sqrt(xp / 100));
    },

    /**
     * Calcule l'XP nécessaire pour un niveau donné
     * @param {number} level - Le niveau cible
     * @returns {number} L'XP nécessaire
     */
    getXPForLevel(level) {
        // Formule inverse: xp = level² * 100
        return level * level * 100;
    }
};