import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/db";
import { logger, serializeError } from "@/lib/logger";
import { resolveInstituteIdForUser } from "@/lib/resolve-institute-for-user";
import { loginSchema } from "@/lib/validators/auth";
import bcrypt from "bcryptjs";
import { ZodError } from "zod";

export const { handlers, signIn, signOut, auth } = NextAuth({
    /** Use the request URL in dev when Next picks another port (e.g. 3001); avoids NEXTAUTH_URL / browser port mismatches. */
    trustHost: true,
    providers: [
        Credentials({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials) {
                try {
                    const { email, password } = await loginSchema.parseAsync(credentials);

                    const user = await prisma.users.findUnique({
                        where: { email },
                    });

                    if (!user || !user.password_hash) {
                        return null;
                    }

                    const isValid = await bcrypt.compare(password, user.password_hash);

                    if (!isValid) {
                        return null;
                    }

                    return {
                        id: user.id,
                        email: user.email,
                        full_name: user.full_name,
                        user_type: user.user_type,
                    };
                } catch (error) {
                    if (error instanceof ZodError) {
                        return null;
                    }
                    return null;
                }
            },
        }),
    ],
    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                /** Credentials provider must set `sub` or server `auth()` / session may not map `user.id` correctly. */
                token.sub = user.id;
                token.id = user.id;
                token.user_type = user.user_type;
                token.full_name = user.full_name;
                try {
                    token.institute_id = await resolveInstituteIdForUser(
                        user.id,
                        user.user_type
                    );
                } catch (e) {
                    logger.error(
                        "resolve_institute_id_jwt",
                        serializeError(e)
                    );
                    token.institute_id = null;
                }
            }
            return token;
        },
        async session({ session, token }) {
            if (token && session.user) {
                const uid = (token.sub ?? token.id) as string | undefined;
                const utype = token.user_type as string | undefined;
                if (!uid || !utype) {
                    return session;
                }
                session.user.id = uid;
                session.user.user_type = utype;
                session.user.full_name = token.full_name as string | null | undefined;
                let instituteId: string | null | undefined =
                    (token.institute_id as string | null | undefined) ?? undefined;
                try {
                    instituteId =
                        (await resolveInstituteIdForUser(uid, utype)) ?? instituteId ?? undefined;
                } catch (e) {
                    logger.error(
                        "resolve_institute_id_session",
                        serializeError(e)
                    );
                }
                session.user.institute_id = instituteId ?? undefined;
                session.user.name =
                    (token.full_name as string | undefined) ?? session.user.email ?? undefined;
            }
            return session;
        },
    },
    pages: {
        signIn: "/login",
        error: "/login",
    },
    session: {
        strategy: "jwt",
    },
    secret: process.env.NEXTAUTH_SECRET,
});
