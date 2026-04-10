export type UserRow = {
    id: string;
    email: string;
    full_name: string;
    user_type: string;
    is_active: boolean | null;
    created_at: string | null;
};

export type UserDetail = UserRow;
