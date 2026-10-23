import { Catch, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../generated/prisma/client.js';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);
  catch(error: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    if (error instanceof HttpException) {
      const body = error.getResponse();
      response.status(error.getStatus()).json(typeof body === 'string'
        ? { statusCode: error.getStatus(), message: body, error: error.name }
        : body);
      return;
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        response.status(409).json({ statusCode: 409, message: 'Record already exists', error: 'Conflict' });
        return;
      }
      if (error.code === 'P2025') {
        response.status(404).json({ statusCode: 404, message: 'Record not found', error: 'Not Found' });
        return;
      }
      if (error.code === 'P2034') {
        response.status(409).json({ statusCode: 409, message: 'Concurrent change; please retry', error: 'Conflict' });
        return;
      }
      if (error.code === 'P2003') {
        response.status(409).json({ statusCode: 409, message: 'Record is referenced or unavailable', error: 'Conflict' });
        return;
      }
    }
    // Only fixed categories and validated Prisma codes are safe to log. Messages,
    // stack traces, query metadata, bodies and URLs may contain credentials/PII.
    let diagnostic = 'UNKNOWN';
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      diagnostic = /^P\d{4}$/.test(error.code) ? error.code : 'PRISMA_KNOWN';
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
      diagnostic = error.errorCode && /^P\d{4}$/.test(error.errorCode) ? error.errorCode : 'PRISMA_INITIALIZATION';
    } else if (error instanceof Prisma.PrismaClientValidationError) {
      diagnostic = 'PRISMA_VALIDATION';
    } else if (error instanceof Prisma.PrismaClientUnknownRequestError) {
      diagnostic = 'PRISMA_UNKNOWN';
    } else if (error instanceof Prisma.PrismaClientRustPanicError) {
      diagnostic = 'PRISMA_ENGINE';
    }
    this.logger.error(`Unhandled API error [${diagnostic}]`);
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({ statusCode: 500, message: 'Internal server error', error: 'Internal Server Error' });
  }
}
