import {
  BadRequestException,
  HttpException,
  HttpStatus,
  type ArgumentsHost,
} from '@nestjs/common';
import type { Request, Response } from 'express';

import { StructuredExceptionFilter } from './structured-exception.filter';

function mockHost(requestId?: string): ArgumentsHost {
  const json = jest.fn();
  const status = jest.fn(() => ({ json }));
  const request = {
    requestId,
    header: jest.fn(),
  } as unknown as Request & { requestId?: string };
  const response = { status } as unknown as Response;
  return {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => request,
    }),
  } as ArgumentsHost;
}

describe('StructuredExceptionFilter', () => {
  const filter = new StructuredExceptionFilter();

  it('maps HttpException to structured JSON with requestId', () => {
    const host = mockHost('req_test');
    const json = host.switchToHttp().getResponse().status as jest.Mock;
    filter.catch(
      new BadRequestException({ code: 'VALIDATION_ERROR', message: 'bad' }),
      host
    );
    expect(json).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    const body = json.mock.results[0].value.json.mock.calls[0][0];
    expect(body).toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'bad',
      requestId: 'req_test',
    });
  });

  it('maps unknown errors to INTERNAL_ERROR', () => {
    const host = mockHost('req_x');
    const status = host.switchToHttp().getResponse().status as jest.Mock;
    filter.catch(new Error('boom'), host);
    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    const body = status.mock.results[0].value.json.mock.calls[0][0];
    expect(body).toMatchObject({
      code: 'INTERNAL_ERROR',
      message: 'boom',
      requestId: 'req_x',
    });
  });

  it('derives BAD_REQUEST code when payload omits code', () => {
    const host = mockHost('r1');
    const status = host.switchToHttp().getResponse().status as jest.Mock;
    filter.catch(new HttpException('nope', HttpStatus.BAD_REQUEST), host);
    const body = status.mock.results[0].value.json.mock.calls[0][0];
    expect(body.code).toBe('BAD_REQUEST');
  });
});