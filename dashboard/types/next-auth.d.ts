// dashboard/types/next-auth.d.ts
// Extension des types NextAuth pour inclure les données Discord

import NextAuth from "next-auth";
import { JWT } from "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    accessToken?: string;
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      username?: string;
      discriminator?: string;
      avatar?: string;
    };
  }

  interface User {
    id: string;
    username?: string;
    discriminator?: string;
    avatar?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: number;
    discordId?: string;
    username?: string;
    discriminator?: string;
    avatar?: string;
  }
}