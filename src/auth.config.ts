import type { NextAuthConfig } from "next-auth"

// Konfigurasi aman-edge (tanpa Prisma/bcrypt) yang dipakai proxy.ts.
// Provider dan adapter ditambahkan di src/auth.ts.
export const authConfig = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/auth/login",
  },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = (user as typeof user & { role?: string }).role
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
        const sessionUser = session.user as typeof session.user & { role?: string }
        sessionUser.role = token.role as string | undefined
      }
      return session
    },
  },
} satisfies NextAuthConfig
