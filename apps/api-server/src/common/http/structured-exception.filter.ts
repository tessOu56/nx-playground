import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { REQUEST_ID_HEADER, structuredErrorBody } from '@nx-playground/api-client/event-stack';
import type { Request, Response } from 'express';

@Catch()
export class StructuredExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request & { requestId?: string }>();
    const requestId = request.requestId ?? request.header(REQUEST_ID_HEADER) ?? 'unknown';

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      const record =
        typeof payload === 'object' && payload !== null
          ? (payload as Record<string, unknown>)
          : undefined;
      const message =
        typeof payload === 'string'
          ? payload
          : record && 'message' in record
            ? String(record.message)
            : exception.message;
      const code =
        record && typeof record.code === 'string'
          ? record.code
          : this.codeForStatus(status);
      let details: unknown;
      if (record && 'message' in record) {
        const { code: _code, message: _message, ...rest } = record;
        details = Object.keys(rest).length > 0 ? rest : record;
      }

      response.status(status).json(
        structuredErrorBody(code, message, requestId, details)
      );
      return;
    }

    const message =
      exception instanceof Error ? exception.message : 'Internal server error';
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(
      structuredErrorBody('INTERNAL_ERROR', message, requestId)
    );
  }

  private codeForStatus(status: number): string {
    if (status === HttpStatus.BAD_REQUEST) return 'BAD_REQUEST';
    if (status === HttpStatus.NOT_FOUND) return 'NOT_FOUND';
    if (status === HttpStatus.CONFLICT) return 'CONFLICT';
    if (status === HttpStatus.UNAUTHORIZED) return 'UNAUTHORIZED';
    if (status === HttpStatus.FORBIDDEN) return 'FORBIDDEN';
    return 'HTTP_ERROR';
  }
}