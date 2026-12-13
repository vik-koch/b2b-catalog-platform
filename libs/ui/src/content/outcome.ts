import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  input,
  PLATFORM_ID,
  viewChild,
} from '@angular/core';

import { PageIntro } from './page-intro';
import { PageTitle } from './page-title';

/**
 * A screen that has ended: what happened, in a title and one sentence, and
 * the ways on, projected. `role` marks one that replaces a form the person
 * was just using: the sentence is announced, and the title takes the focus
 * the form's removed button dropped.
 *
 *   <ui-outcome [title]="text.doneHeading" [message]="text.done">
 *     <a uiButton routerLink="/">{{ home }}</a>
 *   </ui-outcome>
 */
@Component({
  selector: 'ui-outcome',
  imports: [PageIntro, PageTitle],
  host: { class: 'block' },
  template: `
    <h1 #heading uiPageTitle tabindex="-1" class="mb-4 focus:outline-none">
      {{ title() }}
    </h1>
    <p uiPageIntro [attr.role]="role()">{{ message() }}</p>
    <div class="mt-8 flex flex-wrap items-center gap-3 empty:hidden">
      <ng-content />
    </div>
  `,
})
export class Outcome {
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly role = input<'alert' | 'status'>();

  private readonly heading =
    viewChild.required<ElementRef<HTMLElement>>('heading');

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    afterNextRender(() => {
      const active = document.activeElement;
      const lost = active === null || active === document.body;
      if (this.role() && lost) this.heading().nativeElement.focus();
    });
  }
}
