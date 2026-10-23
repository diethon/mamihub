import { Logger } from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import { ApiExceptionFilter } from './exception.filter.js';

function handle(error: unknown) {
  const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  const host = { switchToHttp: () => ({ getResponse: () => response }) } as unknown as ArgumentsHost;
  const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  new ApiExceptionFilter().catch(error, host);
  return { response, log };
}

describe('API exception diagnostics', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each(['P2021', 'P2022', 'P1001'])('logs only the safe Prisma code %s, without message or metadata', code => {
    const error = new Prisma.PrismaClientKnownRequestError('private SQL with secret-password', {
      code, clientVersion: 'test', meta: { column: 'private-phone', query: 'private SQL' },
    });
    const { response, log } = handle(error);
    expect(log).toHaveBeenCalledExactlyOnceWith(`Unhandled API error [${code}]`);
    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledExactlyOnceWith({ statusCode: 500, message: 'Internal server error', error: 'Internal Server Error' });
  });

  it('logs initialization error codes without exposing the connection string', () => {
    const { log } = handle(new Prisma.PrismaClientInitializationError('postgresql://private:secret@host/database', 'test', 'P1001'));
    expect(log).toHaveBeenCalledExactlyOnceWith('Unhandled API error [P1001]');
  });

  it('uses a fixed category for validation failures instead of logging input', () => {
    const { log } = handle(new Prisma.PrismaClientValidationError('private request input', { clientVersion: 'test' }));
    expect(log).toHaveBeenCalledExactlyOnceWith('Unhandled API error [PRISMA_VALIDATION]');
  });

  it('does not trust an unexpected error code or generic error message', () => {
    const { log } = handle(new Prisma.PrismaClientKnownRequestError('private message', { code: 'secret\nconnection', clientVersion: 'test' }));
    expect(log).toHaveBeenCalledExactlyOnceWith('Unhandled API error [PRISMA_KNOWN]');
    new ApiExceptionFilter().catch(new Error('secret-password'), { switchToHttp: () => ({ getResponse: () => ({ status: () => ({ json: () => undefined }) }) }) } as unknown as ArgumentsHost);
    expect(log).toHaveBeenLastCalledWith('Unhandled API error [UNKNOWN]');
  });

  it.each([['P2002', 409], ['P2025', 404], ['P2034', 409], ['P2003', 409]] as const)('preserves handled %s responses', (code, status) => {
    const { response, log } = handle(new Prisma.PrismaClientKnownRequestError('private message', { code, clientVersion: 'test' }));
    expect(response.status).toHaveBeenCalledWith(status);
    expect(log).not.toHaveBeenCalled();
  });
});
