/** Shared JSON envelope shapes from `lib/api-response` routes. */

export type PaginationMeta = {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
};

export type PaginatedPayload<T> = {
    data: T;
    pagination?: PaginationMeta;
};

export type ApiErrorBody = {
    error?: { message?: string };
    message?: string;
};
