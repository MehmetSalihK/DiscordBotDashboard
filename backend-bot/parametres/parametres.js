// parametres/parametres.js
// Fichier de configuration pour activer/désactiver fonctionnalités du bot.
// Tous les libellés et commentaires sont en français.

module.exports = {
  // Activer ou désactiver les commandes préfixées (true = activé).
  enablePrefixCommands: true, // Enable/Disable prefix commands

  // Préfixe par défaut du bot (peut être surchargé par serveur).
  defaultPrefix: "!", // Default prefix for the bot

  // Activer les interactions / slash commands (true = activé).
  enableInteractions: true, // Should the interactions be enabled

  // Activer les context commands (clic droit -> utilisateur / message).
  enableContextCommands: false, // Should contexts be enabled

  // Enregistrement global des slash commands (true = global / false = guild-only).
  // ATTENTION: les slash commands globales prennent jusqu'à 1h à propager.
  registerInteractionsGlobally: false, // Should the interactions be registered globally

  // Si registerInteractionsGlobally = false, préciser l'ID de la guild de dev pour tests.
  devGuildId: process.env.DEV_GUILD_ID || null,
};