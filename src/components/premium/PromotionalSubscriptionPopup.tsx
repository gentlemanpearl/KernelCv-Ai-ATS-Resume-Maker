'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useSubscription } from '@/contexts/SubscriptionContext'

export function PromotionalSubscriptionPopup() {
  const { data: session, status } = useSession()
  const { isPremium, openUpgradeModal } = useSubscription()
  const pathname = usePathname()
  const hasTriggeredRef = useRef(false)

  useEffect(() => {
    // If user is already on Pro / Premium tier, never show promotional popup
    if (isPremium) return
    if (status === 'loading') return

    const isSignedIn = Boolean(session?.user)
    const isHomePage = pathname === '/'

    // Persona 1: New guest user visiting the home page -> strictly 3 seconds delay
    if (!isSignedIn && isHomePage) {
      const guestKey = 'kernelcv_guest_home_popup_shown'
      const alreadyShown = sessionStorage.getItem(guestKey)
      if (!alreadyShown && !hasTriggeredRef.current) {
        hasTriggeredRef.current = true
        sessionStorage.setItem(guestKey, 'true')

        const timer = setTimeout(() => {
          openUpgradeModal()
        }, 3000) // Strictly 3 seconds for new user visiting home page

        return () => clearTimeout(timer)
      }
      return
    }

    // Persona 2: Signed-in user on free plan who hasn't purchased premium
    if (isSignedIn) {
      const userEmail = session?.user?.email || 'user'
      const memberKey = `kernelcv_member_free_popup_${userEmail}`
      const alreadyShown = sessionStorage.getItem(memberKey)

      if (!alreadyShown && !hasTriggeredRef.current) {
        hasTriggeredRef.current = true
        sessionStorage.setItem(memberKey, 'true')

        // 1.8 seconds delay after sign-in / navigation so the workspace renders cleanly first
        const timer = setTimeout(() => {
          openUpgradeModal()
        }, 1800)

        return () => clearTimeout(timer)
      }
    }
  }, [isPremium, status, session?.user, pathname, openUpgradeModal])

  return null
}
