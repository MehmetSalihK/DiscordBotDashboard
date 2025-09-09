// dashboard/pages/api/auth/[...nextauth].ts
// Configuration NextAuth pour l'authentification Discord

import NextAuth from "next-auth";
import DiscordProvider from "next-auth/providers/discord";
import type { NextAuthOptions, Profile } from "next-auth";

// Interface pour le profil Discord
interface DiscordProfile extends Profile {
  id: string;
  username: string;
  discriminator: string;
  avatar: string;
  email?: string;
}

// Configuration des options NextAuth
export const authOptions: NextAuthOptions = {
  // Utiliser JWT uniquement pour éviter les problèmes d'adaptateur
  // adapter: undefined, // Pas d'adaptateur pour le moment
  
  providers: [
    DiscordProvider({
      clientId: process.env.CLIENT_ID!,
      clientSecret: process.env.CLIENT_SECRET!,
      authorization: {
        params: {
          scope: 'identify email guilds'
        }
      }
    })
  ],
  
  // Secret pour signer les tokens JWT
  secret: process.env.SESSION_SECRET,
  
  // Configuration des pages personnalisées
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error'
  },
  
  // Configuration des callbacks
  callbacks: {
    // Callback JWT - appelé quand un JWT est créé, mis à jour ou accédé
    async jwt({ token, account, profile }) {
      // Persister le token d'accès OAuth dans le JWT lors de la première connexion
      if (account) {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        token.expiresAt = account.expires_at;
      }
      
      // Ajouter les informations du profil Discord
      if (profile) {
        const discordProfile = profile as DiscordProfile;
        token.discordId = discordProfile.id;
        token.username = discordProfile.username;
        token.discriminator = discordProfile.discriminator;
        token.avatar = discordProfile.avatar;
      }
      
      return token;
    },
    
    // Callback Session - appelé quand une session est vérifiée
    async session({ session, token }) {
      // Envoyer les propriétés à la session côté client
      session.accessToken = token.accessToken as string;
      session.user.id = token.discordId as string;
      session.user.username = token.username as string;
      session.user.discriminator = token.discriminator as string;
      session.user.avatar = token.avatar as string;
      
      return session;
    },
    
    // Callback de redirection - contrôle où l'utilisateur est redirigé après connexion
    async redirect({ url, baseUrl }) {
      // Permet les redirections relatives
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      // Permet les redirections vers le même domaine
      else if (new URL(url).origin === baseUrl) return url;
      return baseUrl;
    }
  },
  
  // Configuration des événements
  events: {
    async signIn({ user, account, profile }) {
      console.log(`✅ Connexion réussie pour ${user.name} (${user.id})`);
    },
    async signOut({ session, token }) {
      console.log(`👋 Déconnexion de l'utilisateur`);
    }
  },
  
  // Configuration de la session
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 jours
    updateAge: 24 * 60 * 60, // 24 heures
  },
  
  // Configuration JWT
  jwt: {
    maxAge: 30 * 24 * 60 * 60, // 30 jours
  },

  // Configuration des cookies
  cookies: {
    sessionToken: {
      name: `next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: false // false pour localhost
      }
    }
  },
  
  // Mode debug en développement
  debug: process.env.NODE_ENV === 'development',
};

// Handler NextAuth standard
export default NextAuth(authOptions);