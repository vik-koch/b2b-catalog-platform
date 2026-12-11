import { Component, inject, input } from '@angular/core';

import { CompanyDocument } from '@b2b-catalog-platform/shared/core/accounts';
import { ACCOUNT_COMPANY_DOCUMENT_PATH } from '@b2b-catalog-platform/shared/storefront/accounts';
import { IconButton } from '@b2b-catalog-platform/ui/actions/icon-button';
import { Hint } from '@b2b-catalog-platform/ui/fields/hint';
import { externalLinkIcon } from '@b2b-catalog-platform/ui/icons/glyphs/external-link';
import { Icon } from '@b2b-catalog-platform/ui/icons/icon';

import { SHARED_TEXT } from '../../../platform/config/shared-text';
import { documentFileCaption } from '../../../platform/document-file';
import { VisitorFileRow } from '../../../platform/visitor-file-row';
import { STOREFRONT_ACCOUNTS_TEXT } from '../accounts-text';

/**
 * The company's own document on its account (FR-AUTH-14), to open. Read
 * only: like the other details the account was approved on, a newer one goes
 * through the shop.
 */
@Component({
  selector: 'app-company-document-panel',
  imports: [IconButton, Hint, Icon, VisitorFileRow],
  template: `
    <app-visitor-file-row
      [fileName]="document().fileName"
      [caption]="caption()"
    >
      <a
        uiIconButton
        [href]="openUrl"
        target="_blank"
        rel="noopener"
        [attr.aria-label]="text.open"
        [title]="text.open"
      >
        <ui-icon [glyph]="externalLinkIcon" />
      </a>
    </app-visitor-file-row>
    <p uiHint class="mt-1">{{ text.hint }}</p>
  `,
})
export class CompanyDocumentPanel {
  private readonly sizes = inject(SHARED_TEXT).fileSize;
  protected readonly text = inject(STOREFRONT_ACCOUNTS_TEXT).account
    .companyDocument;

  readonly document = input.required<CompanyDocument>();

  protected readonly openUrl = ACCOUNT_COMPANY_DOCUMENT_PATH;
  protected readonly externalLinkIcon = externalLinkIcon;

  protected caption(): string {
    return documentFileCaption(this.document(), this.sizes);
  }
}
