import React from 'react'
import { Auth0Provider } from '@auth0/auth0-react'
import { Capacitor } from '@capacitor/core'

export default function AuthWrapper({ children }) {
  const domain   = import.meta.env.VITE_AUTH0_DOMAIN
  const clientId = import.meta.env.VITE_AUTH0_CLIENT_ID
  const isNative = Capacitor.isNativePlatform()

  // Native redirect URI per Auth0 quickstart:
  const pkg = 'com.signsense.app'
  const redirectNative = `${pkg}://${domain}/capacitor/${pkg}/callback`
  const redirectWeb    = window.location.origin

  return (
    <Auth0Provider
      domain={domain}
      clientId={clientId}
      cacheLocation="localstorage"
      useRefreshTokens
      useRefreshTokensFallback={false}
      authorizationParams={{
        redirect_uri: isNative ? redirectNative : redirectWeb,
      }}
    >
      {children}
    </Auth0Provider>
  )
}
