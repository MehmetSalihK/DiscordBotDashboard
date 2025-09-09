// commands/prefix/admin/levelrewards.js
// Commande admin pour gérer les récompenses de rôles automatiques basées sur les niveaux

const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const LevelReward = require('../../../models/LevelReward');
const UserXP = require('../../../models/UserXP');

module.exports = {
    name: 'levelrewards',
    aliases: ['lr', 'levelroles', 'rewards'],
    description: 'Gérer les récompenses de rôles automatiques basées sur les niveaux',
    usage: 'levelrewards <add|remove|list|toggle> [niveau] [rôle] [description]',
    category: 'admin',
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    
    /**
     * Exécute la commande levelrewards
     * @param {Object} params - Paramètres de la commande
     * @param {Client} params.client - Le client Discord
     * @param {Message} params.message - Le message de la commande
     * @param {Array} params.args - Les arguments de la commande
     * @param {Object} params.guildConf - Configuration du serveur
     * @param {String} params.prefix - Le préfixe utilisé
     */
    async execute({ client, message, args, guildConf, prefix }) {
        try {
            const action = args[0]?.toLowerCase();
            
            if (!action) {
                return message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor('#ff6b6b')
                        .setTitle('❌ Action manquante')
                        .setDescription(`Utilisez : \`${prefix}levelrewards <add|remove|list|toggle> [niveau] [rôle] [description]\``)
                        .addFields(
                            { name: 'add', value: 'Ajouter une récompense', inline: true },
                            { name: 'remove', value: 'Supprimer une récompense', inline: true },
                            { name: 'list', value: 'Lister les récompenses', inline: true },
                            { name: 'toggle', value: 'Activer/désactiver une récompense', inline: true }
                        )
                    ]
                });
            }
            
            switch (action) {
                case 'add':
                    await this.addReward(message, args, prefix);
                    break;
                case 'remove':
                case 'delete':
                    await this.removeReward(message, args, prefix);
                    break;
                case 'list':
                case 'show':
                    await this.listRewards(message);
                    break;
                case 'toggle':
                case 'enable':
                case 'disable':
                    await this.toggleReward(message, args, prefix);
                    break;
                default:
                    return message.reply({
                        embeds: [new EmbedBuilder()
                            .setColor('#ff6b6b')
                            .setTitle('❌ Action invalide')
                            .setDescription(`Actions disponibles : \`add\`, \`remove\`, \`list\`, \`toggle\``)
                        ]
                    });
            }
        } catch (error) {
            console.error('Erreur dans levelrewards:', error);
            message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#ff6b6b')
                    .setTitle('❌ Erreur')
                    .setDescription('Une erreur est survenue lors de l\'exécution de la commande.')
                ]
            });
        }
    },
    
    async addReward(message, args, prefix) {
        const level = parseInt(args[1]);
        const roleInput = args[2];
        const description = args.slice(3).join(' ') || '';
        
        if (!level || level < 1) {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#ff6b6b')
                    .setTitle('❌ Niveau invalide')
                    .setDescription(`Utilisez : \`${prefix}levelrewards add <niveau> <rôle> [description]\``)
                ]
            });
        }
        
        if (!roleInput) {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#ff6b6b')
                    .setTitle('❌ Rôle manquant')
                    .setDescription(`Utilisez : \`${prefix}levelrewards add <niveau> <rôle> [description]\``)
                ]
            });
        }
        
        // Résoudre le rôle
        let role = message.mentions.roles.first();
        if (!role) {
            role = message.guild.roles.cache.find(r => 
                r.name.toLowerCase() === roleInput.toLowerCase() ||
                r.id === roleInput
            );
        }
        
        if (!role) {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#ff6b6b')
                    .setTitle('❌ Rôle introuvable')
                    .setDescription('Le rôle spécifié n\'existe pas sur ce serveur.')
                ]
            });
        }
        
        // Vérifier que le bot peut gérer ce rôle
        if (role.position >= message.guild.members.me.roles.highest.position) {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#ff6b6b')
                    .setTitle('❌ Permissions insuffisantes')
                    .setDescription('Je ne peux pas gérer ce rôle car il est plus haut que mon rôle le plus élevé.')
                ]
            });
        }
        
        try {
            const reward = await LevelReward.setReward(
                message.guild.id,
                level,
                role.id,
                role.name,
                description
            );
            
            message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#4CAF50')
                    .setTitle('✅ Récompense ajoutée')
                    .setDescription(`Récompense configurée pour le niveau **${level}**`)
                    .addFields(
                        { name: 'Rôle', value: `${role}`, inline: true },
                        { name: 'Description', value: description || 'Aucune', inline: true }
                    )
                ]
            });
        } catch (error) {
            if (error.code === 11000) {
                message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor('#ff6b6b')
                        .setTitle('❌ Récompense existante')
                        .setDescription(`Une récompense existe déjà pour le niveau **${level}**. Utilisez \`${prefix}levelrewards remove ${level}\` pour la supprimer d'abord.`)
                    ]
                });
            } else {
                throw error;
            }
        }
    },
    
    async removeReward(message, args, prefix) {
        const level = parseInt(args[1]);
        
        if (!level || level < 1) {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#ff6b6b')
                    .setTitle('❌ Niveau invalide')
                    .setDescription(`Utilisez : \`${prefix}levelrewards remove <niveau>\``)
                ]
            });
        }
        
        const reward = await LevelReward.removeReward(message.guild.id, level);
        
        if (!reward) {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#ff6b6b')
                    .setTitle('❌ Récompense introuvable')
                    .setDescription(`Aucune récompense configurée pour le niveau **${level}**.`)
                ]
            });
        }
        
        message.reply({
            embeds: [new EmbedBuilder()
                .setColor('#4CAF50')
                .setTitle('✅ Récompense supprimée')
                .setDescription(`La récompense du niveau **${level}** (${reward.roleName}) a été supprimée.`)
            ]
        });
    },
    
    async listRewards(message) {
        const rewards = await LevelReward.find({ guildId: message.guild.id })
            .sort({ level: 1 });
        
        if (rewards.length === 0) {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#ffa726')
                    .setTitle('📋 Aucune récompense')
                    .setDescription('Aucune récompense de niveau n\'est configurée sur ce serveur.')
                ]
            });
        }
        
        const embed = new EmbedBuilder()
            .setColor('#2196F3')
            .setTitle('🏆 Récompenses de niveau')
            .setDescription(`**${rewards.length}** récompense(s) configurée(s)`);
        
        for (const reward of rewards) {
            const role = message.guild.roles.cache.get(reward.roleId);
            const status = reward.isActive ? '✅' : '❌';
            const roleDisplay = role ? role.toString() : `~~${reward.roleName}~~ (supprimé)`;
            
            embed.addFields({
                name: `${status} Niveau ${reward.level}`,
                value: `**Rôle:** ${roleDisplay}\n**Description:** ${reward.description || 'Aucune'}`,
                inline: true
            });
        }
        
        message.reply({ embeds: [embed] });
    },
    
    async toggleReward(message, args, prefix) {
        const level = parseInt(args[1]);
        
        if (!level || level < 1) {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#ff6b6b')
                    .setTitle('❌ Niveau invalide')
                    .setDescription(`Utilisez : \`${prefix}levelrewards toggle <niveau>\``)
                ]
            });
        }
        
        const reward = await LevelReward.findOne({ guildId: message.guild.id, level });
        
        if (!reward) {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#ff6b6b')
                    .setTitle('❌ Récompense introuvable')
                    .setDescription(`Aucune récompense configurée pour le niveau **${level}**.`)
                ]
            });
        }
        
        const updatedReward = reward.isActive 
            ? await LevelReward.disableReward(message.guild.id, level)
            : await LevelReward.enableReward(message.guild.id, level);
        
        const status = updatedReward.isActive ? 'activée' : 'désactivée';
        const emoji = updatedReward.isActive ? '✅' : '❌';
        
        message.reply({
            embeds: [new EmbedBuilder()
                .setColor(updatedReward.isActive ? '#4CAF50' : '#ff6b6b')
                .setTitle(`${emoji} Récompense ${status}`)
                .setDescription(`La récompense du niveau **${level}** (${reward.roleName}) a été **${status}**.`)
            ]
        });
    }
};