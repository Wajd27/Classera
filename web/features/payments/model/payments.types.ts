export type PaymentRow = {
    id: string;
    amount: string | number;
    currency: string | null;
    payment_date: string;
    payment_method: string;
    payment_status: string | null;
    students?: {
        users_students_user_idTousers: { full_name: string; email: string } | null;
    };
};
