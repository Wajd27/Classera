import { prisma } from '@/lib/db'
import { errorResponse, successResponse } from '@/lib/api-response'

export const dynamic = 'force-dynamic'

export async function GET() {
    try {
        await prisma.$queryRaw`SELECT 1`
        return successResponse({
            status: 'ok',
            timestamp: new Date().toISOString(),
            database: 'connected',
        })
    } catch (e) {
        console.error('Health DB check failed:', e)
        return errorResponse(
            'DATABASE_UNAVAILABLE',
            'Database connection failed',
            undefined,
            503
        )
    }
}
