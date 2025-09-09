import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Utilitaires pour le formatage des données
export function formatNumber(num: number): string {
  return new Intl.NumberFormat('fr-FR').format(num)
}

export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  
  if (hours > 0) {
    return `${hours}h ${minutes}m ${secs}s`
  } else if (minutes > 0) {
    return `${minutes}m ${secs}s`
  } else {
    return `${secs}s`
  }
}

export function formatTimeVocal(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  
  if (hours > 0) {
    return `${hours}h ${minutes.toString().padStart(2, '0')}m`
  } else {
    return `${minutes}m`
  }
}

export function getDiscordAvatarUrl(userId: string, avatarHash?: string): string {
  if (avatarHash) {
    return `https://cdn.discordapp.com/avatars/${userId}/${avatarHash}.png?size=128`
  }
  return `https://cdn.discordapp.com/embed/avatars/${parseInt(userId) % 5}.png`
}

export function getGuildIconUrl(guildId: string, iconHash?: string): string {
  if (iconHash) {
    return `https://cdn.discordapp.com/icons/${guildId}/${iconHash}.png?size=128`
  }
  return '/default-server-icon.svg'
}