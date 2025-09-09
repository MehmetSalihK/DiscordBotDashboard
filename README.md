# LFNBoT - Bot Discord + Dashboard

Un projet complet comprenant un bot Discord avec système XP et un dashboard web pour la gestion.

## 🚀 Fonctionnalités

### Bot Discord
- **Commandes Admin** : ban, unban, logs (statistiques complètes)
- **Commandes Modérateur** : kick, mute, unmute
- **Commandes Fun** : dice, leaderboard XP avec pagination
- **Commandes Utils** : ping, help/aide avec pagination, serverinfo, userinfo
- **Système XP** : Gain d'XP par message et temps vocal (avec cooldown anti-spam)
- **Logs avancés** : Statistiques de messages, temps vocal, statuts des membres

### Dashboard Web
- **Authentification Discord OAuth2** avec NextAuth
- **Gestion des serveurs** : Paramètres, leaderboard, logs
- **Page profil utilisateur** avec statistiques XP globales
- **Graphiques interactifs** pour visualiser les données
- **Interface responsive** avec Tailwind CSS

## 📋 Prérequis

- Node.js 18+ 
- MongoDB (local ou cloud)
- Application Discord (Bot + OAuth2)

## ⚙️ Configuration

### 1. Créer une application Discord

1. Allez sur [Discord Developer Portal](https://discord.com/developers/applications)
2. Créez une nouvelle application
3. Dans l'onglet "Bot" :
   - Créez un bot et copiez le token
   - Activez les intents nécessaires : `GUILD_MEMBERS`, `MESSAGE_CONTENT`
4. Dans l'onglet "OAuth2" :
   - Ajoutez l'URL de redirection : `http://localhost:3000/api/auth/callback/discord`
   - Copiez le Client ID et Client Secret

### 2. Configuration des variables d'environnement

#### Backend Bot (.env)
```env
# Bot Discord
BOT_TOKEN=votre_bot_token_ici
CLIENT_ID=votre_client_id_ici

# MongoDB
MONGO_CONNECTION=mongodb://localhost:27017/lfnbot
# Ou pour MongoDB Atlas :
# MONGO_CONNECTION=mongodb+srv://username:password@cluster.mongodb.net/lfnbot

# Configuration
PREFIX=!
OWNER_ID=votre_user_id_discord
```

#### Dashboard (.env.local)
```env
# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=votre_secret_session_aleatoire_tres_long

# Discord OAuth2
DISCORD_CLIENT_ID=votre_client_id_ici
DISCORD_CLIENT_SECRET=votre_client_secret_ici

# MongoDB (même que le bot)
MONGODB_URI=mongodb://localhost:27017/lfnbot
# Ou pour MongoDB Atlas :
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/lfnbot
```

### 3. Installation des dépendances

#### Backend Bot
```bash
cd backend-bot
npm install
```

#### Dashboard
```bash
cd dashboard
npm install
```

## 🚀 Lancement

### 1. Démarrer MongoDB

**MongoDB local :**
```bash
# Windows
net start MongoDB

# macOS/Linux
sudo systemctl start mongod
```

**MongoDB Atlas :** Assurez-vous que votre cluster est actif.

### 2. Lancer le Bot Discord

```bash
cd backend-bot
npm start
```

Le bot devrait se connecter et afficher :
```
✅ Bot connecté en tant que BotName#1234
🔗 Connecté à MongoDB
📝 123 commandes slash enregistrées
```

### 3. Lancer le Dashboard

```bash
cd dashboard
npm run dev
```

Le dashboard sera accessible sur : http://localhost:3000

## 📖 Utilisation

### Commandes Bot

#### Commandes Prefix (avec !)
```
!help - Affiche l'aide avec pagination
!ping - Teste la latence du bot
!dice [faces] - Lance un dé
!leaderboard - Affiche le classement XP
!serverinfo - Informations du serveur
!userinfo [@utilisateur] - Informations d'un utilisateur

# Admin uniquement
!ban @utilisateur [raison] - Bannir un utilisateur
!unban userID [raison] - Débannir un utilisateur
!logs - Statistiques complètes du serveur

# Modérateur uniquement
!kick @utilisateur [raison] - Expulser un utilisateur
!mute @utilisateur [durée] [raison] - Rendre muet un utilisateur
!unmute @utilisateur - Enlever le mute
```

#### Commandes Slash (/)
Toutes les commandes prefix sont aussi disponibles en slash commands :
```
/help - Aide interactive
/ping - Test de latence
/dice faces:6 - Lance un dé à 6 faces
/leaderboard - Classement XP
/ban user:@utilisateur reason:"Raison" - Bannir
/logs - Statistiques du serveur
```

### Dashboard

1. **Connexion** : Connectez-vous avec Discord OAuth2
2. **Accueil** : Voir tous vos serveurs où vous êtes admin
3. **Paramètres serveur** : Modifier le préfixe et les options
4. **Leaderboard** : Classement XP avec pagination
5. **Logs** : Statistiques détaillées avec graphiques
6. **Profil** : Vos statistiques XP globales

## 🗄️ Structure de la base de données

### Collections MongoDB

#### `guildconfigs`
```javascript
{
  guildId: String,
  prefix: String,
  xpEnabled: Boolean,
  welcomeEnabled: Boolean,
  welcomeChannelId: String,
  welcomeMessage: String,
  logsEnabled: Boolean,
  logsChannelId: String,
  autoRoleEnabled: Boolean,
  autoRoleId: String,
  mutedRoleId: String
}
```

#### `userxps`
```javascript
{
  guildId: String,
  userId: String,
  xp: Number,
  level: Number,
  messagesCount: Number,
  timeInVocal: Number, // en minutes
  lastMessageTime: Date,
  lastVocalTime: Date
}
```

#### `users` (NextAuth)
```javascript
{
  discordId: String,
  name: String,
  email: String,
  image: String,
  username: String,
  discriminator: String,
  avatar: String,
  emailVerified: Date
}
```

## 🔧 Scripts disponibles

### Backend Bot
```bash
npm start          # Lancer le bot
npm run dev        # Lancer en mode développement (nodemon)
npm run deploy     # Déployer les commandes slash
```

### Dashboard
```bash
npm run dev        # Serveur de développement
npm run build      # Build de production
npm start          # Serveur de production
npm run lint       # Vérification ESLint
npm run type-check # Vérification TypeScript
```

## 🎨 Personnalisation

### Modifier les couleurs du dashboard
Éditez `dashboard/tailwind.config.js` pour personnaliser les couleurs.

### Ajouter des commandes
1. Créez un fichier dans `backend-bot/commands/prefix/` ou `backend-bot/commands/slashcommands/`
2. Suivez la structure des commandes existantes
3. Redémarrez le bot

### Modifier les niveaux XP
Éditez la fonction `calculateLevel()` dans :
- `backend-bot/utils/xpSystem.js`
- `dashboard/pages/api/guilds/[id]/leaderboard.ts`

## 🐛 Dépannage

### Le bot ne se connecte pas
- Vérifiez le `BOT_TOKEN` dans le .env
- Assurez-vous que le bot a les permissions nécessaires
- Vérifiez que MongoDB est accessible

### Le dashboard ne fonctionne pas
- Vérifiez les variables d'environnement dans `.env.local`
- Assurez-vous que l'URL de redirection Discord est correcte
- Vérifiez la connexion MongoDB

### Erreurs de permissions
- Le bot doit avoir les permissions : `Send Messages`, `Embed Links`, `Manage Messages`, `Kick Members`, `Ban Members`
- L'utilisateur doit être admin du serveur pour accéder au dashboard

### Base de données
```bash
# Vérifier la connexion MongoDB
mongo # ou mongosh pour les versions récentes
show dbs
use lfnbot
show collections
```

## 📝 Licence

Ce projet est sous licence MIT. Voir le fichier `LICENSE` pour plus de détails.

## 🤝 Contribution

1. Fork le projet
2. Créez une branche pour votre fonctionnalité (`git checkout -b feature/AmazingFeature`)
3. Commit vos changements (`git commit -m 'Add some AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrez une Pull Request

## 📞 Support

Pour toute question ou problème :
- Ouvrez une issue sur GitHub
- Consultez la documentation Discord.js
- Vérifiez les logs du bot et du dashboard

---

**Développé avec ❤️ en utilisant Discord.js, Next.js, TypeScript et MongoDB**