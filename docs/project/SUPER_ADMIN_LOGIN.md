# Super admin web login

Platform operators sign in through the same **Credentials** provider as other users: a row in **`users`** with `user_type = super_admin` and a valid `password_hash` is enough for `POST /api/auth/callback/credentials`.

## `super_admins` table vs `users`

- Some seeds or legacy flows may create rows only in **`super_admins`**. That table is used by SQL helpers such as `auth.is_super_admin()` in RLS.
- **NextAuth `authorize()`** only loads **`users`** by email. For web login, ensure a matching **`users`** row exists (you can mirror email/type from `super_admins` or create a dedicated platform user).

## Institute context

[`web/lib/resolve-institute-for-user.ts`](../../web/lib/resolve-institute-for-user.ts) resolves `session.user.institute_id` for `super_admin`: optional `institute_managers` rows, else preference `current_institute_id`, else first active institute. Use the **institute switcher** (managers) or preferences when managing multiple tenants.

## Security

Treat super-admin accounts like production credentials: strong password, MFA where available at the IdP layer, and minimal headcount.
