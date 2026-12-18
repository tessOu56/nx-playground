import { Injectable, NestMiddleware } from '@nestjs/common';
import { REQUEST_ID_HEADER, resolveRequestId } from '@nx-playground/api-client/event-stack';
import type { NextFunction, Request, Response } from 'express';

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const incoming = req.header(REQUEST_ID_HEADER);
    const requestId = resolveRequestId(incoming);
    req.requestId = requestId;
    res.setHeader(REQUEST_ID_HEADER, requestId);
    next();
  }
}