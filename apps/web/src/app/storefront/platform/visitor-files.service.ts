import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { DOCUMENT, inject, Injectable } from '@angular/core';
import { lastValueFrom } from 'rxjs';

import {
  StagedVisitorFile,
  VISITOR_FILE_MAX_UPLOAD_BYTES,
  VISITOR_FILE_PATH,
  VISITOR_FILE_REFUSALS,
  VisitorFileRefusal,
} from '@b2b-catalog-platform/shared/platform';

/** Why a file did not stage: a refusal the API gave, or no answer at all. */
export type StageFailure = VisitorFileRefusal | 'failed';

/**
 * Sends a visitor's file ahead of the form that carries it (NFR-SEC-11):
 * multipart, outside the contracts like every upload. The token it returns
 * is what the form sends.
 */
@Injectable({ providedIn: 'root' })
export class VisitorFilesService {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);

  async stage(file: File): Promise<StagedVisitorFile | StageFailure> {
    // Said at once rather than after sending megabytes to be told.
    if (file.size > VISITOR_FILE_MAX_UPLOAD_BYTES) return 'file-too-large';
    const form = new FormData();
    form.append('file', file);
    try {
      return await lastValueFrom(
        this.http.post<StagedVisitorFile>(
          `${this.document.location.origin}${VISITOR_FILE_PATH}`,
          form,
        ),
      );
    } catch (error) {
      const code =
        error instanceof HttpErrorResponse ? error.error?.code : undefined;
      return (VISITOR_FILE_REFUSALS as readonly string[]).includes(code)
        ? (code as VisitorFileRefusal)
        : 'failed';
    }
  }
}
