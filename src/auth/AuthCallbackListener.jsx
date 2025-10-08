import { useEffect } from 'react'
import { useAuth0 } from '@auth0/auth0-react'
import { App as CapApp } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { Capacitor } from '@capacitor/core'

export default function AuthCallbackListener() {
  const { handleRedirectCallback } = useAuth0()

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return

    const sub = CapApp.addListener('appUrlOpen', async ({ url }) => {
      // Auth0 will return to your custom scheme with ?code=...&state=...
      const hasAuthParams = url.includes('state') && (url.includes('code') || url.includes('error'))
      if (hasAuthParams) {
        await handleRedirectCallback(url)
      }
      // Close the in-app browser (SFSafariViewController on iOS)
      await Browser.close()
    })

    return () => { sub.remove() }
  }, [handleRedirectCallback])

  return null
}
