// commands/prefix/utils/help.js
// Commande d'aide améliorée avec pagination, boutons et menu de sélection

const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');

module.exports = {
    name: 'help',
    description: 'Affiche la liste des commandes disponibles avec navigation avancée',
    aliases: ['aide', 'h', 'commands'],
    usage: 'help [commande|catégorie]',
    category: 'Utilitaire',
    cooldown: 3,

    async execute({ message, args, client, prefix }) {
        try {
            const { commands } = client;

            // Si une commande spécifique est demandée
            if (args.length > 0) {
                const commandName = args[0].toLowerCase();
                const command = commands.get(commandName) || commands.find(cmd => cmd.aliases && cmd.aliases.includes(commandName));

                if (command) {
                    return this.showCommandDetails(message, command, prefix);
                }

                // Vérifier si c'est une catégorie
                const categoryCommands = this.getCommandsByCategory(commands, commandName);
                if (categoryCommands.length > 0) {
                    return this.showCategoryCommands(message, commandName, categoryCommands, prefix);
                }

                const notFoundEmbed = new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Commande introuvable')
                    .setDescription(`Aucune commande ou catégorie trouvée pour \`${commandName}\`.`)
                    .addFields({
                        name: '💡 Suggestion',
                        value: `Utilisez \`${prefix}help\` pour voir toutes les commandes disponibles.`,
                        inline: false
                    })
                    .setTimestamp();

                return message.reply({ embeds: [notFoundEmbed] });
            }

            // Affichage principal avec menu de sélection
            return this.showMainHelp(message, commands, prefix);

        } catch (error) {
            console.error('[HELP PREFIX COMMAND ERROR]', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#ff0000')
                .setTitle('❌ Erreur')
                .setDescription('Une erreur est survenue lors de l\'affichage de l\'aide.')
                .setTimestamp();

            await message.reply({ embeds: [errorEmbed] });
        }
    },

    /**
     * Affiche l'aide principale avec menu de sélection
     */
    async showMainHelp(message, commands, prefix) {
        const categories = this.getCategories(commands);
        const totalCommands = commands.size;

        const mainEmbed = new EmbedBuilder()
            .setColor('#00d4ff')
            .setTitle('📚 Centre d\'aide - LFNBoT')
            .setDescription('Bienvenue dans le système d\'aide interactif ! Utilisez le menu ci-dessous pour naviguer par catégorie.')
            .addFields(
                {
                    name: '⚙️ Préfixe actuel',
                    value: `\`${prefix}\``,
                    inline: true
                },
                {
                    name: '📊 Total des commandes',
                    value: `${totalCommands}`,
                    inline: true
                },
                {
                    name: '📂 Catégories',
                    value: `${Object.keys(categories).length}`,
                    inline: true
                },
                {
                    name: '💡 Utilisation',
                    value: `• \`${prefix}help <commande>\` - Détails d'une commande\n• \`${prefix}help <catégorie>\` - Commandes d'une catégorie\n• Utilisez le menu pour naviguer par catégorie`,
                    inline: false
                }
            )
            .setThumbnail(message.guild?.iconURL({ dynamic: true }) || null)
            .setFooter({
                text: `Demandé par ${message.author.tag}`,
                iconURL: message.author.displayAvatarURL({ dynamic: true })
            })
            .setTimestamp();

        // Menu de sélection des catégories
        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId(`help_category_${message.author.id}`)
            .setPlaceholder('🔍 Sélectionnez une catégorie...')
            .addOptions(
                {
                    label: 'Toutes les commandes',
                    description: `Afficher toutes les ${totalCommands} commandes`,
                    value: 'all',
                    emoji: '📋'
                },
                ...Object.entries(categories).map(([category, cmds]) => ({
                    label: category,
                    description: `${cmds.length} commande(s) disponible(s)`,
                    value: category.toLowerCase(),
                    emoji: this.getCategoryEmoji(category)
                }))
            );

        // Boutons de navigation
        const buttonRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`help_refresh_${message.author.id}`)
                    .setLabel('🔄 Actualiser')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`help_search_${message.author.id}`)
                    .setLabel('🔍 Rechercher')
                    .setStyle(ButtonStyle.Primary)
            );

        const selectRow = new ActionRowBuilder().addComponents(selectMenu);
        
        const sentMessage = await message.reply({
            embeds: [mainEmbed],
            components: [selectRow, buttonRow]
        });

        // Collecteur pour les interactions
        const collector = sentMessage.createMessageComponentCollector({
            time: 300000 // 5 minutes
        });

        collector.on('collect', async (interaction) => {
            if (!interaction.customId.includes(message.author.id)) {
                return interaction.reply({
                    content: '❌ Vous ne pouvez pas utiliser ces boutons.',
                    ephemeral: true
                });
            }

            await interaction.deferUpdate();

            if (interaction.isStringSelectMenu()) {
                const selectedCategory = interaction.values[0];
                
                if (selectedCategory === 'all') {
                    await this.showAllCommands(interaction, commands, prefix, 1);
                } else {
                    const categoryCommands = this.getCommandsByCategory(commands, selectedCategory);
                    await this.showCategoryCommandsInteraction(interaction, selectedCategory, categoryCommands, prefix);
                }
            } else if (interaction.isButton()) {
                const [, action] = interaction.customId.split('_');
                
                if (action === 'refresh') {
                    // Actualiser l'aide principale
                    const newCategories = this.getCategories(commands);
                    const newEmbed = new EmbedBuilder()
                        .setColor('#00d4ff')
                        .setTitle('📚 Centre d\'aide - LFNBoT')
                        .setDescription('Bienvenue dans le système d\'aide interactif ! Utilisez le menu ci-dessous pour naviguer par catégorie.')
                        .addFields(
                            {
                                name: '⚙️ Préfixe actuel',
                                value: `\`${prefix}\``,
                                inline: true
                            },
                            {
                                name: '📊 Total des commandes',
                                value: `${commands.size}`,
                                inline: true
                            },
                            {
                                name: '📂 Catégories',
                                value: `${Object.keys(newCategories).length}`,
                                inline: true
                            },
                            {
                                name: '💡 Utilisation',
                                value: `• \`${prefix}help <commande>\` - Détails d'une commande\n• \`${prefix}help <catégorie>\` - Commandes d'une catégorie\n• Utilisez le menu pour naviguer par catégorie`,
                                inline: false
                            }
                        )
                        .setThumbnail(message.guild?.iconURL({ dynamic: true }) || null)
                        .setFooter({
                            text: `Actualisé par ${message.author.tag}`,
                            iconURL: message.author.displayAvatarURL({ dynamic: true })
                        })
                        .setTimestamp();

                    await interaction.editReply({ embeds: [newEmbed] });
                }
            }
        });

        collector.on('end', async () => {
            try {
                const disabledSelectRow = new ActionRowBuilder()
                    .addComponents(
                        StringSelectMenuBuilder.from(selectMenu).setDisabled(true)
                    );
                
                const disabledButtonRow = new ActionRowBuilder();
                buttonRow.components.forEach(button => {
                    disabledButtonRow.addComponents(
                        ButtonBuilder.from(button).setDisabled(true)
                    );
                });

                await sentMessage.edit({ components: [disabledSelectRow, disabledButtonRow] });
            } catch (error) {
                // Ignore les erreurs de modification
            }
        });
    },

    /**
     * Affiche les détails d'une commande spécifique
     */
    async showCommandDetails(message, command, prefix) {
        const embed = new EmbedBuilder()
            .setColor('#00ff00')
            .setTitle(`📖 Détails de la commande \`${command.name}\``)
            .setDescription(command.description || 'Aucune description disponible')
            .addFields(
                {
                    name: '🔧 Utilisation',
                    value: `\`${prefix}${command.usage || command.name}\``,
                    inline: false
                },
                {
                    name: '📂 Catégorie',
                    value: command.category || 'Non définie',
                    inline: true
                },
                {
                    name: '⏱️ Cooldown',
                    value: command.cooldown ? `${command.cooldown}s` : 'Aucun',
                    inline: true
                }
            )
            .setFooter({
                text: `Demandé par ${message.author.tag}`,
                iconURL: message.author.displayAvatarURL({ dynamic: true })
            })
            .setTimestamp();

        if (command.aliases && command.aliases.length > 0) {
            embed.addFields({
                name: '🔀 Alias',
                value: command.aliases.map(alias => `\`${alias}\``).join(', '),
                inline: false
            });
        }

        if (command.permissions && command.permissions.length > 0) {
            embed.addFields({
                name: '🔒 Permissions requises',
                value: command.permissions.join(', '),
                inline: false
            });
        }

        return message.reply({ embeds: [embed] });
    },

    /**
     * Affiche les commandes d'une catégorie
     */
    async showCategoryCommands(message, categoryName, commands, prefix) {
        const embed = new EmbedBuilder()
            .setColor('#ffa500')
            .setTitle(`📂 Commandes de la catégorie "${categoryName.charAt(0).toUpperCase() + categoryName.slice(1)}"`)
            .setDescription(commands.map(cmd => 
                `\`${prefix}${cmd.name}\` - ${cmd.description || 'Aucune description'}`
            ).join('\n'))
            .addFields({
                name: '📊 Statistiques',
                value: `${commands.length} commande(s) dans cette catégorie`,
                inline: false
            })
            .setFooter({
                text: `Demandé par ${message.author.tag}`,
                iconURL: message.author.displayAvatarURL({ dynamic: true })
            })
            .setTimestamp();

        return message.reply({ embeds: [embed] });
    },

    /**
     * Affiche les commandes d'une catégorie (interaction)
     */
    async showCategoryCommandsInteraction(interaction, categoryName, commands, prefix) {
        const embed = new EmbedBuilder()
            .setColor('#ffa500')
            .setTitle(`📂 Commandes de la catégorie "${categoryName.charAt(0).toUpperCase() + categoryName.slice(1)}"`)
            .setDescription(commands.map(cmd => 
                `\`${prefix}${cmd.name}\` - ${cmd.description || 'Aucune description'}`
            ).join('\n'))
            .addFields({
                name: '📊 Statistiques',
                value: `${commands.length} commande(s) dans cette catégorie`,
                inline: false
            })
            .setFooter({
                text: `Sélectionné par ${interaction.user.tag}`,
                iconURL: interaction.user.displayAvatarURL({ dynamic: true })
            })
            .setTimestamp();

        await interaction.editReply({ embeds: [embed] });
    },

    /**
     * Affiche toutes les commandes avec pagination
     */
    async showAllCommands(interaction, commands, prefix, page = 1) {
        const commandsPerPage = 10;
        const commandsArray = Array.from(commands.values());
        const totalPages = Math.ceil(commandsArray.length / commandsPerPage);
        
        const startIndex = (page - 1) * commandsPerPage;
        const endIndex = startIndex + commandsPerPage;
        const pageCommands = commandsArray.slice(startIndex, endIndex);

        const embed = new EmbedBuilder()
            .setColor('#00d4ff')
            .setTitle('📋 Toutes les commandes')
            .setDescription(pageCommands.map(cmd => 
                `\`${prefix}${cmd.name}\` - ${cmd.description || 'Aucune description'}`
            ).join('\n'))
            .setFooter({
                text: `Page ${page}/${totalPages} • ${commandsArray.length} commandes au total`,
                iconURL: interaction.user.displayAvatarURL({ dynamic: true })
            })
            .setTimestamp();

        // Boutons de pagination
        const row = new ActionRowBuilder();
        
        if (page > 1) {
            row.addComponents(
                new ButtonBuilder()
                    .setCustomId(`help_all_prev_${interaction.user.id}_${page - 1}`)
                    .setLabel('⬅️ Précédent')
                    .setStyle(ButtonStyle.Primary)
            );
        }
        
        if (page < totalPages) {
            row.addComponents(
                new ButtonBuilder()
                    .setCustomId(`help_all_next_${interaction.user.id}_${page + 1}`)
                    .setLabel('Suivant ➡️')
                    .setStyle(ButtonStyle.Primary)
            );
        }

        row.addComponents(
            new ButtonBuilder()
                .setCustomId(`help_back_${interaction.user.id}`)
                .setLabel('🔙 Retour')
                .setStyle(ButtonStyle.Secondary)
        );

        await interaction.editReply({ embeds: [embed], components: [row] });
    },

    /**
     * Récupère les catégories et leurs commandes
     */
    getCategories(commands) {
        const categories = {};
        
        commands.forEach(command => {
            const category = command.category || 'Autres';
            if (!categories[category]) {
                categories[category] = [];
            }
            categories[category].push(command);
        });
        
        return categories;
    },

    /**
     * Récupère les commandes d'une catégorie spécifique
     */
    getCommandsByCategory(commands, categoryName) {
        const category = categoryName.toLowerCase();
        return Array.from(commands.values()).filter(cmd => 
            (cmd.category || 'autres').toLowerCase() === category
        );
    },

    /**
     * Récupère l'emoji d'une catégorie
     */
    getCategoryEmoji(category) {
        const emojis = {
            'Admin': '👑',
            'Modération': '🛡️',
            'Fun': '🎮',
            'Utilitaire': '🔧',
            'Autres': '📦'
        };
        return emojis[category] || '📁';
    }
};