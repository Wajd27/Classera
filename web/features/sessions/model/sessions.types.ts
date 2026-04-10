export type SessionRow = {
    id: string;
    title: string;
    scheduled_date: string;
    start_time: string;
    end_time: string;
    status: string | null;
    session_type: string;
    courses?: { title: string; code: string | null };
};
