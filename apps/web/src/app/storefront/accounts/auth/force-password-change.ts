import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';

import { Button } from '@b2b-catalog-platform/ui/actions/button';
import { DialogPanel } from '@b2b-catalog-platform/ui/overlay/dialog-panel';
import { DialogTitle } from '@b2b-catalog-platform/ui/overlay/dialog-title';

import { AuthService } from '../../../platform/auth/auth.service';
import { STOREFRONT_ACCOUNTS_TEXT } from '../accounts-text';
import { ChangePasswordForm } from './change-password-form';

/**
 * Forces a password change on an account still on one it was handed (the
 * bootstrap admin's comes from the deployment secrets). In the shell, so it
 * follows the account everywhere. Esc is swallowed; the way out is to log out.
 * A nudge, not a boundary: the API gates nothing on the flag.
 */
@Component({
  selector: 'app-force-password-change',
  imports: [DialogTitle, ChangePasswordForm, Button, DialogPanel],
  template: `
    <!-- Deferred: mounted on every page, and the form's code is not every
         visitor's to download. -->
    @defer (when open()) {
      @if (open()) {
        <dialog
          (cancel)="$event.preventDefault()"
          aria-labelledby="force-password-change-heading"
          uiDialogPanel
        >
          @if (changed()) {
            <h2 id="force-password-change-heading" uiDialogTitle class="mb-2">
              {{ text.heading }}
            </h2>
            <!-- Read with the button that takes the focus: inside the modal, as
                 the rest of the page is inert. -->
            <p
              id="force-password-change-done"
              class="mb-6 text-sm text-ink-subtle"
            >
              {{ text.success }}
            </p>
            <button
              #continue
              uiButton
              type="button"
              aria-describedby="force-password-change-done"
              (click)="changed.set(false)"
            >
              {{ text.forcedContinue }}
            </button>
          } @else {
            <h2 id="force-password-change-heading" uiDialogTitle class="mb-2">
              {{ text.forcedHeading }}
            </h2>
            <p class="mb-6 text-sm text-ink-subtle">{{ text.forcedIntro }}</p>

            <app-change-password-form
              idPrefix="forced-change-password"
              (changed)="onChanged()"
            />

            <button
              uiButton
              variant="secondary"
              type="button"
              class="mt-6"
              (click)="logout()"
            >
              {{ authText.logout }}
            </button>
          }
        </dialog>
      }
    }
  `,
})
export class ForcePasswordChange {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly authText = inject(STOREFRONT_ACCOUNTS_TEXT).auth;
  protected readonly text = this.authText.changePassword;
  private readonly injector = inject(Injector);
  private readonly continueButton =
    viewChild<ElementRef<HTMLElement>>('continue');

  /** `user()` is null until the session resolves, so nothing flashes. */
  private readonly mustChange = computed(
    () => this.auth.user()?.mustChangePassword ?? false,
  );

  /** Holds the dialog open for the success: the flag clears with it. */
  protected readonly changed = signal(false);

  protected readonly open = computed(() => this.mustChange() || this.changed());

  /** The form goes with the success, and its focus with it: on to the one
   * way on. */
  protected onChanged(): void {
    this.changed.set(true);
    afterNextRender(() => this.continueButton()?.nativeElement.focus(), {
      injector: this.injector,
    });
  }

  protected async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/');
  }
}
