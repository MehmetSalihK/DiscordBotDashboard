// commands/slashcommands/fun/dice.js
// Commande slash pour lancer un dé aléatoire (1 à 6)

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('dice')
        .setDescription('Lance un dé aléatoire (1 à 6)')
        .setDMPermission(true),

    category: 'Fun',

    /**
     * Exécution de la commande dice (commande slash)
     * @param {ChatInputCommandInteraction} interaction - L'interaction de la commande
     */
    async execute(interaction) {
        try {
            // Génération d'un nombre aléatoire entre 1 et 6
            const diceResult = Math.floor(Math.random() * 6) + 1;

            // Emojis pour chaque face du dé
            const diceEmojis = {
                1: '⚀',
                2: '⚁',
                3: '⚂',
                4: '⚃',
                5: '⚄',
                6: '⚅'
            };

            // Couleurs selon le résultat
            const colors = {
                1: '#ff4757', // Rouge
                2: '#ff6b35', // Orange
                3: '#ffa502', // Jaune
                4: '#2ed573', // Vert clair
                5: '#1e90ff', // Bleu
                6: '#8e44ad'  // Violet
            };

            // Messages selon le résultat
            const messages = {
                1: 'Pas de chance ! 😅',
                2: 'Pas terrible... 😐',
                3: 'Moyen ! 🤔',
                4: 'Pas mal ! 😊',
                5: 'Très bien ! 😄',
                6: 'Excellent ! 🎉'
            };

            // Création de l'embed
            const diceEmbed = new EmbedBuilder()
                .setColor(colors[diceResult])
                .setTitle('🎲 Lancer de dé')
                .setDescription(`${diceEmojis[diceResult]} **${diceResult}** ${diceEmojis[diceResult]}`)
                .addFields(
                    {
                        name: '🎯 Résultat',
                        value: messages[diceResult],
                        inline: true
                    },
                    {
                        name: '👤 Lancé par',
                        value: interaction.user.tag,
                        inline: true
                    }
                )
                .setThumbnail('https://cdn.discordapp.com/emojis/🎲.png')
                .setFooter({
                    text: interaction.guild ? `Serveur: ${interaction.guild.name}` : 'Message privé',
                    iconURL: interaction.guild ? interaction.guild.iconURL({ dynamic: true }) : null
                })
                .setTimestamp();

            // Envoi du message
            await interaction.reply({ embeds: [diceEmbed] });

            // Log dans la console
            const location = interaction.guild ? interaction.guild.name : 'DM';
            console.log(`[DICE SLASH] ${interaction.user.tag} a lancé un dé et obtenu ${diceResult} sur ${location}`);

        } catch (error) {
            console.error('[DICE SLASH COMMAND ERROR]', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#ff0000')
                .setTitle('❌ Erreur')
                .setDescription('Une erreur est survenue lors du lancer de dé.')
                .addFields({
                    name: '🔍 Détails',
                    value: error.message || 'Erreur inconnue',
                    inline: false
                })
                .setTimestamp();

            if (interaction.replied || interaction.deferred) {
                await interaction.editReply({ embeds: [errorEmbed] });
            } else {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        }
    }
};