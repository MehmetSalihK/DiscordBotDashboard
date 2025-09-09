// commands/slashcommands/utils/serverinfo.js
// Commande slash pour afficher les informations détaillées du serveur

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('serverinfo')
        .setDescription('Affiche les informations détaillées du serveur Discord')
        .addBooleanOption(option =>
            option.setName('privé')
                .setDescription('Afficher la réponse uniquement pour vous')
                .setRequired(false)
        ),

    async execute(interaction) {
        try {
            const ephemeral = interaction.options.getBoolean('privé') || false;
            const guild = interaction.guild;
            
            if (!guild) {
                return interaction.reply({
                    content: '❌ Cette commande ne peut être utilisée que dans un serveur.',
                    ephemeral: true
                });
            }

            await interaction.deferReply({ ephemeral });

            // Récupération des informations du serveur
            const owner = await guild.fetchOwner();
            const createdAt = guild.createdAt;
            const memberCount = guild.memberCount;
            const channelCount = guild.channels.cache.size;
            const roleCount = guild.roles.cache.size;
            const emojiCount = guild.emojis.cache.size;
            const boostCount = guild.premiumSubscriptionCount || 0;
            const boostLevel = guild.premiumTier;
            
            // Calcul de l'âge du serveur
            const ageInDays = Math.floor((Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
            const ageText = this.formatAge(ageInDays);
            
            // Statistiques des membres
            const members = await guild.members.fetch();
            const humans = members.filter(member => !member.user.bot).size;
            const bots = members.filter(member => member.user.bot).size;
            const onlineMembers = members.filter(member => member.presence?.status === 'online').size;
            
            // Statistiques des channels
            const textChannels = guild.channels.cache.filter(channel => channel.type === 0).size;
            const voiceChannels = guild.channels.cache.filter(channel => channel.type === 2).size;
            const categories = guild.channels.cache.filter(channel => channel.type === 4).size;
            
            // Niveau de vérification
            const verificationLevels = {
                0: 'Aucune',
                1: 'Faible',
                2: 'Moyenne',
                3: 'Élevée',
                4: 'Très élevée'
            };
            
            // Niveau de boost
            const boostLevels = {
                0: 'Aucun boost',
                1: 'Niveau 1',
                2: 'Niveau 2',
                3: 'Niveau 3'
            };
            
            // Création de l'embed
            const embed = new EmbedBuilder()
                .setColor('#5865f2')
                .setTitle(`📊 Informations du serveur : ${guild.name}`)
                .setThumbnail(guild.iconURL({ dynamic: true, size: 1024 }) || null)
                .addFields(
                    {
                        name: '👑 Propriétaire',
                        value: `${owner.user.tag}\n<@${owner.id}>`,
                        inline: true
                    },
                    {
                        name: '📅 Créé le',
                        value: `<t:${Math.floor(createdAt.getTime() / 1000)}:F>\n*Il y a ${ageText}*`,
                        inline: true
                    },
                    {
                        name: '🆔 ID du serveur',
                        value: `\`${guild.id}\``,
                        inline: true
                    },
                    {
                        name: '👥 Membres',
                        value: `**Total:** ${memberCount}\n**Humains:** ${humans}\n**Bots:** ${bots}\n**En ligne:** ${onlineMembers}`,
                        inline: true
                    },
                    {
                        name: '📺 Channels',
                        value: `**Total:** ${channelCount}\n**Texte:** ${textChannels}\n**Vocal:** ${voiceChannels}\n**Catégories:** ${categories}`,
                        inline: true
                    },
                    {
                        name: '🎭 Autres',
                        value: `**Rôles:** ${roleCount}\n**Emojis:** ${emojiCount}\n**Stickers:** ${guild.stickers.cache.size}`,
                        inline: true
                    },
                    {
                        name: '🔒 Sécurité',
                        value: `**Vérification:** ${verificationLevels[guild.verificationLevel]}\n**Filtre de contenu:** ${this.getContentFilterLevel(guild.explicitContentFilter)}`,
                        inline: true
                    },
                    {
                        name: '💎 Boost',
                        value: `**Niveau:** ${boostLevels[boostLevel]}\n**Boosts:** ${boostCount}`,
                        inline: true
                    },
                    {
                        name: '🌍 Région',
                        value: guild.preferredLocale || 'Non définie',
                        inline: true
                    }
                )
                .setFooter({
                    text: `Demandé par ${interaction.user.tag}`,
                    iconURL: interaction.user.displayAvatarURL({ dynamic: true })
                })
                .setTimestamp();
            
            // Ajouter la bannière si elle existe
            if (guild.bannerURL()) {
                embed.setImage(guild.bannerURL({ dynamic: true, size: 1024 }));
            }
            
            // Ajouter la description si elle existe
            if (guild.description) {
                embed.setDescription(`*${guild.description}*`);
            }
            
            // Ajouter les fonctionnalités du serveur
            const features = this.getServerFeatures(guild.features);
            if (features.length > 0) {
                embed.addFields({
                    name: '✨ Fonctionnalités',
                    value: features.join(', '),
                    inline: false
                });
            }
            
            await interaction.editReply({ embeds: [embed] });
            
        } catch (error) {
            console.error('[SERVERINFO SLASH COMMAND ERROR]', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor('#ff0000')
                .setTitle('❌ Erreur')
                .setDescription('Une erreur est survenue lors de la récupération des informations du serveur.')
                .setTimestamp();
            
            if (interaction.deferred) {
                await interaction.editReply({ embeds: [errorEmbed] });
            } else {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        }
    },
    
    /**
     * Formate l'âge du serveur en format lisible
     */
    formatAge(days) {
        if (days < 30) {
            return `${days} jour(s)`;
        } else if (days < 365) {
            const months = Math.floor(days / 30);
            return `${months} mois`;
        } else {
            const years = Math.floor(days / 365);
            const remainingMonths = Math.floor((days % 365) / 30);
            if (remainingMonths > 0) {
                return `${years} an(s) et ${remainingMonths} mois`;
            }
            return `${years} an(s)`;
        }
    },
    
    /**
     * Récupère le niveau de filtre de contenu
     */
    getContentFilterLevel(level) {
        const levels = {
            0: 'Désactivé',
            1: 'Membres sans rôle',
            2: 'Tous les membres'
        };
        return levels[level] || 'Inconnu';
    },
    
    /**
     * Récupère les fonctionnalités du serveur
     */
    getServerFeatures(features) {
        const featureNames = {
            'ANIMATED_BANNER': 'Bannière animée',
            'ANIMATED_ICON': 'Icône animée',
            'APPLICATION_COMMAND_PERMISSIONS_V2': 'Permissions de commandes v2',
            'AUTO_MODERATION': 'Auto-modération',
            'BANNER': 'Bannière',
            'COMMUNITY': 'Communauté',
            'CREATOR_MONETIZABLE_PROVISIONAL': 'Monétisation créateur (provisoire)',
            'CREATOR_STORE_PAGE': 'Page de boutique créateur',
            'DEVELOPER_SUPPORT_SERVER': 'Serveur de support développeur',
            'DISCOVERABLE': 'Découvrable',
            'FEATURABLE': 'Mis en avant',
            'INVITES_DISABLED': 'Invitations désactivées',
            'INVITE_SPLASH': 'Écran d\'invitation',
            'MEMBER_VERIFICATION_GATE_ENABLED': 'Vérification des membres',
            'MORE_STICKERS': 'Plus de stickers',
            'NEWS': 'Actualités',
            'PARTNERED': 'Partenaire',
            'PREVIEW_ENABLED': 'Aperçu activé',
            'RAID_ALERTS_DISABLED': 'Alertes de raid désactivées',
            'ROLE_ICONS': 'Icônes de rôles',
            'ROLE_SUBSCRIPTIONS_AVAILABLE_FOR_PURCHASE': 'Abonnements de rôles disponibles',
            'ROLE_SUBSCRIPTIONS_ENABLED': 'Abonnements de rôles activés',
            'TICKETED_EVENTS_ENABLED': 'Événements payants',
            'VANITY_URL': 'URL personnalisée',
            'VERIFIED': 'Vérifié',
            'VIP_REGIONS': 'Régions VIP',
            'WELCOME_SCREEN_ENABLED': 'Écran de bienvenue'
        };
        
        return features
            .map(feature => featureNames[feature] || feature)
            .filter(feature => feature);
    }
};