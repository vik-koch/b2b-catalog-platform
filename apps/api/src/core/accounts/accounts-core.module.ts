import { createHash } from 'node:crypto';
import { Logger, Module } from '@nestjs/common';

import { jwtSecret, SessionModule } from '../../platform/auth/session.module';
import {
  ALTERNATE_LAYOUT,
  COMPANY_ID_FORMATS,
  loadAlternateLayout,
  loadCompanyIdFormats,
  loadPhoneInput,
  loadPhoneRule,
  PHONE_INPUT,
  PHONE_RULE,
} from '../../platform/config/deployment-config';
import { env } from '../../platform/env';
import { MAIL_TEXT, MailText } from '../../platform/mail/mail-text';
import { MailModule } from '../../platform/mail/mail.module';
import { MailService } from '../../platform/mail/mail.service';
import { VisitorFilesModule } from '../../platform/visitor-files/visitor-files.module';
import { AccountDeletion } from './account-deletion';
import { AccountErasure } from './account-erasure';
import { AccountInvitations } from './account-invitations';
import {
  ACCEPTED_CUSTOMER_TYPES,
  loadAcceptedCustomerTypes,
  loadSignInStep,
} from './accounts-config';
import { CompanyDocuments } from './company-documents';
import { PasswordPolicy } from './password-policy';
import { PasswordResetService } from './password-reset.service';
import { PasswordTokenService } from './password-token.service';
import { PasswordService } from './password.service';
import { HttpCallCheck } from './sign-in-step/http-call-check';
import { HttpCodeDelivery } from './sign-in-step/http-code-delivery';
import { MailCallCheck } from './sign-in-step/mail-call-check';
import { MailCodeDelivery } from './sign-in-step/mail-code-delivery';
import { SignInCodes } from './sign-in-step/sign-in-codes';
import { SIGN_IN_PROOF, SignInProof } from './sign-in-step/sign-in-proof';
import {
  SIGN_IN_STEP_CONFIG,
  SIGN_IN_STEP_SECRET,
  SignInStep,
} from './sign-in-step/sign-in-step';
import { StaffUsersService } from './staff-users.service';
import { UsersService } from './users.service';

/**
 * How the step proves the number: the deployment's sidecar when it names one,
 * the account's mailbox otherwise. Which one is logged at boot, because only
 * a sidecar is a second factor.
 */
function signInProof(mail: MailService, text: MailText): SignInProof {
  const logger = new Logger('SignInStep');
  if (env.SIGN_IN_CALL_URL) {
    logger.log('Sign-in calls are checked through the call sidecar');
    return {
      kind: 'call',
      check: new HttpCallCheck(env.SIGN_IN_CALL_URL, env.SIGN_IN_CALL_TOKEN),
    };
  }
  if (env.SIGN_IN_CODE_URL) {
    logger.log('Sign-in codes are sent through the code sidecar');
    return {
      kind: 'code',
      delivery: new HttpCodeDelivery(
        env.SIGN_IN_CODE_URL,
        env.SIGN_IN_CODE_TOKEN,
      ),
    };
  }
  if (env.SIGN_IN_MAIL_KIND === 'call') {
    logger.log('Sign-in calls are stood in for by mail (no second factor)');
    return { kind: 'call', check: new MailCallCheck(mail, text) };
  }
  logger.log('Sign-in codes are sent by mail (no second factor)');
  return { kind: 'code', delivery: new MailCodeDelivery(mail, text) };
}

/** The pending sign-in's own key, derived from the session secret so that one
 * cannot be presented as the other. */
function signInStepSecret(): string {
  return createHash('sha256')
    .update(`sign-in-step:${jwtSecret()}`)
    .digest('hex');
}

/** What every audience acts on an account through, the customer exchange
 * included. Re-exports the session, so an accounts module needs only this. */
@Module({
  // The erasure steps come from the app root (ACCOUNT_ERASURE_STEPS).
  imports: [SessionModule, MailModule, VisitorFilesModule],
  providers: [
    { provide: PHONE_INPUT, useFactory: loadPhoneInput },
    { provide: PHONE_RULE, useFactory: loadPhoneRule },
    { provide: COMPANY_ID_FORMATS, useFactory: loadCompanyIdFormats },
    { provide: ALTERNATE_LAYOUT, useFactory: loadAlternateLayout },
    {
      provide: ACCEPTED_CUSTOMER_TYPES,
      useFactory: loadAcceptedCustomerTypes,
    },
    { provide: SIGN_IN_STEP_CONFIG, useFactory: loadSignInStep },
    { provide: SIGN_IN_STEP_SECRET, useFactory: signInStepSecret },
    {
      provide: SIGN_IN_PROOF,
      useFactory: signInProof,
      inject: [MailService, MAIL_TEXT],
    },
    SignInCodes,
    SignInStep,
    PasswordService,
    PasswordTokenService,
    PasswordPolicy,
    PasswordResetService,
    StaffUsersService,
    AccountInvitations,
    UsersService,
    AccountErasure,
    AccountDeletion,
    CompanyDocuments,
  ],
  exports: [
    SessionModule,
    UsersService,
    PHONE_INPUT,
    PHONE_RULE,
    ACCEPTED_CUSTOMER_TYPES,
    SIGN_IN_PROOF,
    SignInStep,
    PasswordService,
    PasswordTokenService,
    PasswordPolicy,
    PasswordResetService,
    StaffUsersService,
    AccountInvitations,
    AccountDeletion,
    CompanyDocuments,
  ],
})
export class AccountsCoreModule {}
