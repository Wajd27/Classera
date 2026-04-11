import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { logger, serializeError } from '@/lib/logger'

export interface ApiError {
    code: string
    message: string
    details?: any
}

export interface ApiResponse<T = any> {
    data?: T
    error?: ApiError
    pagination?: {
        page: number
        limit: number
        total: number
        totalPages: number
    }
}

export function successResponse<T>(
    data: T,
    status: number = 200,
    pagination?: ApiResponse<T>['pagination']
): NextResponse<ApiResponse<T>> {
    const body: ApiResponse<T> = { data }
    if (pagination) body.pagination = pagination
    return NextResponse.json<ApiResponse<T>>(body, { status })
}

export function errorResponse(
    code: string,
    message: string,
    details?: any,
    status: number = 400
): NextResponse<ApiResponse> {
    return NextResponse.json<ApiResponse>(
        {
            error: {
                code,
                message,
                details,
            },
        },
        { status }
    )
}

export function handleValidationError(error: ZodError): NextResponse<ApiResponse> {
    return errorResponse(
        'VALIDATION_ERROR',
        'Invalid request data',
        error.errors,
        400
    )
}

export function handleDatabaseError(error: any): NextResponse<ApiResponse> {
    logger.error('database_error', serializeError(error))

    if (error.code === 'P2002') {
        return errorResponse(
            'DUPLICATE_ERROR',
            'A record with this value already exists',
            undefined,
            409
        )
    }

    if (error.code === 'P2025') {
        return errorResponse(
            'NOT_FOUND',
            'Record not found',
            undefined,
            404
        )
    }

    return errorResponse(
        'DATABASE_ERROR',
        'A database error occurred',
        undefined,
        500
    )
}

export function handleAuthError(message: string = 'Unauthorized'): NextResponse<ApiResponse> {
    return errorResponse('UNAUTHORIZED', message, undefined, 401)
}

export function handlePermissionError(message: string = 'Forbidden'): NextResponse<ApiResponse> {
    return errorResponse('FORBIDDEN', message, undefined, 403)
}
