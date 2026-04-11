import { vi } from "vitest";

/** Minimal `TransactionClient` shape for `resolveInstituteScope` + list handlers. */
export function mockTxForInstituteManager(instituteId: string) {
    return {
        institute_managers: {
            findMany: vi.fn().mockResolvedValue([{ institute_id: instituteId }]),
        },
        teachers: { findMany: vi.fn().mockResolvedValue([]) },
        students: { findMany: vi.fn().mockResolvedValue([]) },
        courses: {
            findMany: vi.fn().mockResolvedValue([]),
            count: vi.fn().mockResolvedValue(0),
        },
        users: {
            findMany: vi.fn().mockResolvedValue([]),
            count: vi.fn().mockResolvedValue(0),
        },
    };
}
