import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/db";
import { loginSchema } from "@/lib/validators/auth";
import bcrypt from "bcryptjs";
import { ZodError } from "zod";

async function resolveInstituteIdForUser(
    userId: string,
    userType: string
): Promise<string | null> {
    if (userType === "institute_manager") {
        const mgr = await prisma.institute_managers.findFirst({
            where: { user_id: userId, is_active: true },
        });
        return mgr?.institute_id ?? null;
    }
    if (userType === "teacher") {
        const t = await prisma.teachers.findFirst({
            where: { user_id: userId },
        });
        return t?.institute_id ?? null;
    }
    if (userType === "student") {
        const s = await prisma.students.findFirst({
            where: { user_id: userId },
        });
        return s?.institute_id ?? null;
    }
    return null;
}

export const { handlers, signIn, signOut, auth } = NextAuth({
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
                token.id = user.id;
                token.user_type = user.user_type;
                token.full_name = user.full_name;
                token.institute_id = await resolveInstituteIdForUser(
                    user.id,
                    user.user_type
                );
            }
            return token;
        },
        async session({ session, token }) {
            if (token && session.user) {
                session.user.id = token.id as string;
                session.user.user_type = token.user_type as string;
                session.user.full_name = token.full_name as string | null | undefined;
                session.user.institute_id = token.institute_id as string | null | undefined;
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
