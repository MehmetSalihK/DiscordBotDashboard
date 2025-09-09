// commands/prefix/fun/dice.js
// Commande préfixe pour lancer un dé aléatoire (1 à 6)

const { EmbedBuilder } = require('discord.js');

module.exports = {
    name: 'dice',
    description: 'Lance un dé aléatoire (1 à 6)',
    usage: 'dice',
    permissions: [],
    category: 'Fun',
    aliases: ['dé', 'de', 'roll'],
    cooldown: 3,

    /**
     * Exécution de la commande dice (commande préfixe)
     * @param {Message} message - Le message de la commande
     * @param {Array} args - Les arguments de la commande
     * @param {Client} client - Le client Discord
     */
    async execute(message, args, client) {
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
                        value: message.author.tag,
                        inline: true
                    }
                )
                .setThumbnail('https://cdn.discordapp.com/emojis/🎲.png')
                .setFooter({
                    text: `Serveur: ${message.guild.name}`,
                    iconURL: message.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            // Envoi du message
            await message.reply({ embeds: [diceEmbed] });

            // Log dans la console
            console.log(`[DICE PREFIX] ${message.author.tag} a lancé un dé et obtenu ${diceResult} sur ${message.guild.name}`);

        } catch (error) {
            console.error('[DICE PREFIX COMMAND ERROR]', error);
            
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

            await message.reply({ embeds: [errorEmbed] });
        }
    }
};