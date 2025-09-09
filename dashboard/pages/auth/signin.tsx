import { GetServerSideProps } from 'next'
import { getProviders, signIn, getSession } from 'next-auth/react'
import { useRouter } from 'next/router'
import { useEffect } from 'react'

interface Provider {
  id: string
  name: string
  type: string
  signinUrl: string
  callbackUrl: string
}

interface SignInProps {
  providers: Record<string, Provider>
  error?: string
}

export default function SignIn({ providers, error }: SignInProps) {
  const router = useRouter()
  const { callbackUrl } = router.query

  useEffect(() => {
    // Auto-redirect to Discord OAuth if it's the only provider
    if (providers?.discord && Object.keys(providers).length === 1) {
      signIn('discord', { callbackUrl: callbackUrl as string || '/' })
    }
  }, [providers, callbackUrl])

  if (!providers) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-white">Chargement...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900">
      <div className="max-w-md w-full space-y-8 p-8">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-extrabold text-white">
            Connexion au Dashboard
          </h2>
          {error && (
            <div className="mt-4 p-4 bg-red-600 text-white rounded-md">
              {error === 'OAuthCreateAccount' 
                ? 'Erreur lors de la création du compte. Veuillez réessayer.'
                : 'Une erreur est survenue lors de la connexion.'}
            </div>
          )}
        </div>
        
        <div className="mt-8 space-y-4">
          {Object.values(providers).map((provider) => (
            <div key={provider.name}>
              <button
                onClick={() => signIn(provider.id, { callbackUrl: callbackUrl as string || '/' })}
                className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
              >
                Se connecter avec {provider.name}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export const getServerSideProps: GetServerSideProps = async (context) => {
  const session = await getSession(context)
  
  // Redirect if already signed in
  if (session) {
    return {
      redirect: {
        destination: '/',
        permanent: false,
      },
    }
  }

  const providers = await getProviders()
  const { error } = context.query

  return {
    props: {
      providers: providers ?? {},
      error: error ?? null,
    },
  }
}