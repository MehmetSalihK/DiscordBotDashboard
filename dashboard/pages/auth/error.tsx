import { useRouter } from 'next/router'
import Link from 'next/link'

const errorMessages: Record<string, string> = {
  Configuration: 'Il y a un problème avec la configuration du serveur.',
  AccessDenied: 'Accès refusé. Vous n\'avez pas les permissions nécessaires.',
  Verification: 'Le token de vérification a expiré ou a déjà été utilisé.',
  OAuthSignin: 'Erreur lors de la construction de l\'URL d\'autorisation.',
  OAuthCallback: 'Erreur lors de la gestion de la réponse du fournisseur OAuth.',
  OAuthCreateAccount: 'Impossible de créer le compte utilisateur dans la base de données.',
  EmailCreateAccount: 'Impossible de créer le compte utilisateur dans la base de données.',
  Callback: 'Erreur dans la route de callback OAuth.',
  OAuthAccountNotLinked: 'Pour confirmer votre identité, connectez-vous avec le même compte que vous avez utilisé à l\'origine.',
  EmailSignin: 'Impossible d\'envoyer l\'email.',
  CredentialsSignin: 'Échec de la connexion. Vérifiez que les détails que vous avez fournis sont corrects.',
  SessionRequired: 'Veuillez vous connecter pour accéder à cette page.',
  Default: 'Une erreur inattendue s\'est produite.'
}

export default function AuthError() {
  const router = useRouter()
  const { error } = router.query
  
  const errorMessage = errorMessages[error as string] || errorMessages.Default

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900">
      <div className="max-w-md w-full space-y-8 p-8">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 text-red-500">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="mt-6 text-3xl font-extrabold text-white">
            Erreur d'authentification
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            {errorMessage}
          </p>
        </div>
        
        <div className="mt-8 space-y-4">
          <Link
            href="/auth/signin"
            className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
          >
            Réessayer la connexion
          </Link>
          
          <Link
            href="/"
            className="group relative w-full flex justify-center py-3 px-4 border border-gray-600 text-sm font-medium rounded-md text-gray-300 bg-transparent hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-colors"
          >
            Retour à l'accueil
          </Link>
        </div>
        
        {error && (
          <div className="mt-4 p-3 bg-gray-800 rounded-md">
            <p className="text-xs text-gray-400">
              Code d'erreur: {error}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}