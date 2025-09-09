// commands/slashcommands/admin/levelrewards.js
// Commande slash admin pour gérer les récompenses de rôles automatiques basées sur les niveaux

const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const LevelReward = require('../../../models/LevelReward');
const UserXP = require('../../../models/UserXP');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('levelrewards')
        .setDescription('Gérer les récompenses de rôles automatiques basées sur les niveaux')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .setDMPermission(false)
        .addSubcommand(subcommand =>
            subcommand
                .setName('add')
                .setDescription('Ajouter une récompense de rôle pour un niveau')
                .addIntegerOption(option =>
                    option
                        .setName('level')
                        .setDescription('Le niveau requis pour obtenir le rôle')
                        .setRequired(true)
                        .setMinValue(1)
                        .setMaxValue(1000)
                )
                .addRoleOption(option =>
                    option
                        .setName('role')
                        .setDescription('Le rôle à attribuer')
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option
                        .setName('description')
                        .setDescription('Description de la récompense (optionnel)')
                        .setRequired(false)
                        .setMaxLength(200)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('remove')
                .setDescription('Supprimer une récompense de niveau')
                .addIntegerOption(option =>
                    option
                        .setName('level')
                        .setDescription('Le niveau de la récompense à supprimer')
                        .setRequired(true)
                        .setMinValue(1)
                        .setMaxValue(1000)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setDescription('Afficher toutes les récompenses de niveau configurées')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('toggle')
                .setDescription('Activer ou désactiver une récompense de niveau')
                .addIntegerOption(option =>
                    option
                        .setName('level')
                        .setDescription('Le niveau de la récompense à activer/désactiver')
                        .setRequired(true)
                        .setMinValue(1)
                        .setMaxValue(1000)
                )
        ),
    
    async execute(interaction) {
        try {
            const subcommand = interaction.options.getSubcommand();
            
            switch (subcommand) {
                case 'add':
                    await this.addReward(interaction);
                    break;
                case 'remove':
                    await this.removeReward(interaction);
                    break;
                case 'list':
                    await this.listRewards(interaction);
                    break;
                case 'toggle':
                    await this.toggleReward(interaction);
                    break;
            }
        } catch (error) {
            console.error('Erreur dans levelrewards slash:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#ff6b6b')
                .setTitle('❌ Erreur')
                .setDescription('Une erreur est survenue lors de l\'exécution de la commande.');
            
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
            } else {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        }
    },
    
    async addReward(interaction) {
        const level = interaction.options.getInteger('level');
        const role = interaction.options.getRole('role');
        const description = interaction.options.getString('description') || '';
        
        // Vérifier que le bot peut gérer ce rôle
        if (role.position >= interaction.guild.members.me.roles.highest.position) {
            return interaction.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#ff6b6b')
                    .setTitle('❌ Permissions insuffisantes')
                    .setDescription('Je ne peux pas gérer ce rôle car il est plus haut que mon rôle le plus élevé.')
                ],
                ephemeral: true
            });
        }
        
        // Vérifier que le rôle n'est pas @everyone
        if (role.id === interaction.guild.id) {
            return interaction.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#ff6b6b')
                    .setTitle('❌ Rôle invalide')
                    .setDescription('Vous ne pouvez pas utiliser le rôle @everyone comme récompense.')
                ],
                ephemeral: true
            });
        }
        
        try {
            const reward = await LevelReward.setReward(
                interaction.guild.id,
                level,
                role.id,
                role.name,
                description
            );
            
            await interaction.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#4CAF50')
                    .setTitle('✅ Récompense ajoutée')
                    .setDescription(`Récompense configurée pour le niveau **${level}**`)
                    .addFields(
                        { name: 'Rôle', value: `${role}`, inline: true },
                        { name: 'Description', value: description || 'Aucune', inline: true }
                    )
                    .setTimestamp()
                ]
            });
        } catch (error) {
            if (error.code === 11000) {
                await interaction.reply({
                    embeds: [new EmbedBuilder()
                        .setColor('#ff6b6b')
                        .setTitle('❌ Récompense existante')
                        .setDescription(`Une récompense existe déjà pour le niveau **${level}**. Supprimez-la d'abord avec \`/levelrewards remove\`.`)
                    ],
                    ephemeral: true
                });
            } else {
                throw error;
            }
        }
    },
    
    async removeReward(interaction) {
        const level = interaction.options.getInteger('level');
        
        const reward = await LevelReward.removeReward(interaction.guild.id, level);
        
        if (!reward) {
            return interaction.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#ff6b6b')
                    .setTitle('❌ Récompense introuvable')
                    .setDescription(`Aucune récompense configurée pour le niveau **${level}**.`)
                ],
                ephemeral: true
            });
        }
        
        await interaction.reply({
            embeds: [new EmbedBuilder()
                .setColor('#4CAF50')
                .setTitle('✅ Récompense supprimée')
                .setDescription(`La récompense du niveau **${level}** (${reward.roleName}) a été supprimée.`)
                .setTimestamp()
            ]
        });
    },
    
    async listRewards(interaction) {
        const rewards = await LevelReward.find({ guildId: interaction.guild.id })
            .sort({ level: 1 });
        
        if (rewards.length === 0) {
            return interaction.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#ffa726')
                    .setTitle('📋 Aucune récompense')
                    .setDescription('Aucune récompense de niveau n\'est configurée sur ce serveur.')
                    .addFields({
                        name: 'Comment commencer ?',
                        value: 'Utilisez `/levelrewards add` pour ajouter votre première récompense !'
                    })
                ],
                ephemeral: true
            });
        }
        
        const embed = new EmbedBuilder()
            .setColor('#2196F3')
            .setTitle('🏆 Récompenses de niveau')
            .setDescription(`**${rewards.length}** récompense(s) configurée(s)`)
            .setTimestamp();
        
        // Grouper les récompenses par chunks de 10 pour éviter la limite des fields
        const chunks = [];
        for (let i = 0; i < rewards.length; i += 10) {
            chunks.push(rewards.slice(i, i + 10));
        }
        
        for (const reward of chunks[0]) { // Afficher seulement les 10 premières
            const role = interaction.guild.roles.cache.get(reward.roleId);
            const status = reward.isActive ? '✅' : '❌';
            const roleDisplay = role ? role.toString() : `~~${reward.roleName}~~ (supprimé)`;
            
            embed.addFields({
                name: `${status} Niveau ${reward.level}`,
                value: `**Rôle:** ${roleDisplay}\n**Description:** ${reward.description || 'Aucune'}`,
                inline: true
            });
        }
        
        if (rewards.length > 10) {
            embed.setFooter({ text: `Affichage de 10/${rewards.length} récompenses` });
        }
        
        await interaction.reply({ embeds: [embed] });
    },
    
    async toggleReward(interaction) {
        const level = interaction.options.getInteger('level');
        
        const reward = await LevelReward.findOne({ guildId: interaction.guild.id, level });
        
        if (!reward) {
            return interaction.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#ff6b6b')
                    .setTitle('❌ Récompense introuvable')
                    .setDescription(`Aucune récompense configurée pour le niveau **${level}**.`)
                ],
                ephemeral: true
            });
        }
        
        const updatedReward = reward.isActive 
            ? await LevelReward.disableReward(interaction.guild.id, level)
            : await LevelReward.enableReward(interaction.guild.id, level);
        
        const status = updatedReward.isActive ? 'activée' : 'désactivée';
        const emoji = updatedReward.isActive ? '✅' : '❌';
        
        await interaction.reply({
            embeds: [new EmbedBuilder()
                .setColor(updatedReward.isActive ? '#4CAF50' : '#ff6b6b')
                .setTitle(`${emoji} Récompense ${status}`)
                .setDescription(`La récompense du niveau **${level}** (${reward.roleName}) a été **${status}**.`)
                .setTimestamp()
            ]
        });
    }
};