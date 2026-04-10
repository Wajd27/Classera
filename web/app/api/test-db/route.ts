import { prisma } from '@/lib/db';
import {
    errorResponse,
    successResponse,
} from '@/lib/api-response';

export const dynamic = 'force-dynamic'

export async function GET() {
    try {
        const userCount = await prisma.users.count();

        const institute = await prisma.institutes.findFirst({
            select: { name: true }
        });

        return successResponse({
            status: 'success',
            message: 'Database connection successful',
            userCount,
            sampleInstitute: institute?.name || 'No institutes found',
            timestamp: new Date().toISOString()
        });
    } catch (error: unknown) {
        console.error('Database connection error:', error);
        const message = error instanceof Error ? error.message : 'Unknown error';
        return errorResponse(
            'DATABASE_ERROR',
            'Database connection failed',
            { message },
            500
        );
    }
}
