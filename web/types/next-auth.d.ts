import NextAuth, { DefaultSession } from "next-auth"
import { JWT } from "next-auth/jwt"

declare module "next-auth" {
    interface Session {
        user: {
            id: string
            user_type: string
            institute_id?: string | null
            full_name?: string | null
        } & DefaultSession["user"]
    }

    interface User {
        id: string
        user_type: string
        institute_id?: string | null
        full_name?: string | null
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        id: string
        user_type: string
        institute_id?: string | null
        full_name?: string | null
    }
}
