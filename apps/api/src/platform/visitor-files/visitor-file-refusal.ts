import {
  CallHandler,
  ExecutionContext,
  HttpException,
  HttpStatus,
  NestInterceptor,
  PayloadTooLargeException,
} from '@nestjs/common';
import { catchError, Observable, throwError } from 'rxjs';

import { VisitorFileRefusal } from '@b2b-catalog-platform/shared/platform';

const REFUSAL_STATUS: Record<VisitorFileRefusal, HttpStatus> = {
  'file-type-not-accepted': HttpStatus.UNSUPPORTED_MEDIA_TYPE,
  'file-too-large': HttpStatus.PAYLOAD_TOO_LARGE,
  'picture-too-large': HttpStatus.PAYLOAD_TOO_LARGE,
  'pdf-locked': HttpStatus.UNPROCESSABLE_ENTITY,
  'file-unreadable': HttpStatus.UNPROCESSABLE_ENTITY,
  'file-expired': HttpStatus.CONFLICT,
};

/** A refusal as the form reads it: its code, under the status that fits. */
export function refusal(reason: VisitorFileRefusal): HttpException {
  return new HttpException(
    { code: reason, message: `File refused: ${reason}` },
    REFUSAL_STATUS[reason],
  );
}

/** Multer's own size refusal carries no code; outside its interceptor, this
 * gives it the one the form words. */
export class SizeRefusalCode implements NestInterceptor {
  intercept(_: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next
      .handle()
      .pipe(
        catchError((error) =>
          throwError(() =>
            error instanceof PayloadTooLargeException
              ? refusal('file-too-large')
              : error,
          ),
        ),
      );
  }
}
