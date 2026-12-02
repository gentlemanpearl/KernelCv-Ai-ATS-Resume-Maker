import NextAuth, { DefaultSession } from "next-auth"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      name?: string | null
      email?: string | null
      image?: string | null
      phone?: string | null
      provider?: string | null
      plan?: 'free' | 'pro'
    } & DefaultSession["user"]
  }

  interface User {
    id: string
    name?: string | null
    email?: string | null
    image?: string | null
    phone?: string | null
    provider?: string | null
    plan?: 'free' | 'pro'
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    uid?: string
    phone?: string | null
    provider?: string | null
    plan?: 'free' | 'pro'
  }
}
