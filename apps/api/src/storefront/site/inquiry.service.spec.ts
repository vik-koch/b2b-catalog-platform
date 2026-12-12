import { Test } from '@nestjs/testing';

import { InquiryRequest } from '@b2b-catalog-platform/shared/storefront/site';

import { ConsentService } from '../../core/site/consent.service';
import { PHONE_INPUT } from '../../platform/config/deployment-config';
import { SHARED_TEXT } from '../../platform/config/shared-text';
import { MAIL_BRANDING } from '../../platform/mail/mail-branding';
import { MailDispatcher } from '../../platform/mail/mail-dispatcher';
import { MAIL_TEXT } from '../../platform/mail/mail-text';
import {
  demoMailBranding,
  demoMailText,
  demoPhoneInput,
  demoSharedText,
} from '../../platform/mail/mail-text.fixture';
import { MailService } from '../../platform/mail/mail.service';
import { MAILER, Mailer } from '../../platform/mail/mailer';
import { SHOP_EVENTS } from '../../platform/shop-events';
import { InquiryService } from './inquiry.service';

const events = { happened: vi.fn(async () => undefined) };

describe('InquiryService', () => {
  const send = vi.fn<(mail: unknown) => Promise<void>>();
  const consents = {
    check: vi.fn(),
    record: vi.fn(),
  };
  let service: InquiryService;
  let mail: MailDispatcher;

  /** The queue is real: the submission returns before the mail goes out. */
  const settle = () => mail.flush();

  const base: InquiryRequest = {
    name: 'Jane Doe',
    email: 'jane@example.com',
    preferredContact: 'email',
    message: 'Do you deliver to Altona?',
  };

  beforeEach(async () => {
    send.mockReset().mockResolvedValue(undefined);
    consents.check.mockReset().mockResolvedValue(null);
    consents.record.mockReset().mockResolvedValue(undefined);
    events.happened.mockClear();
    const moduleRef = await Test.createTestingModule({
      providers: [
        InquiryService,
        MailService,
        MailDispatcher,
        { provide: MAILER, useValue: { send } satisfies Mailer },
        { provide: MAIL_TEXT, useValue: demoMailText },
        { provide: SHARED_TEXT, useValue: demoSharedText },
        { provide: MAIL_BRANDING, useValue: demoMailBranding },
        { provide: PHONE_INPUT, useValue: demoPhoneInput },
        { provide: ConsentService, useValue: consents },
        { provide: SHOP_EVENTS, useValue: events },
      ],
    }).compile();
    service = moduleRef.get(InquiryService);
    mail = moduleRef.get(MailDispatcher);
  });

  it('sends the shop an email for a clean submission', async () => {
    await service.submit(base);
    await settle();

    expect(send).toHaveBeenCalledTimes(1);
    const [message] = send.mock.calls[0] as [{ to: string; replyTo?: string }];
    expect(message.to).toBeTruthy();
    expect(message.replyTo).toBe('jane@example.com');
  });

  it('silently drops a submission with the honeypot filled', async () => {
    await service.submit({ ...base, website: 'http://spam.example' });
    await settle();

    expect(send).not.toHaveBeenCalled();
    expect(events.happened).not.toHaveBeenCalled();
  });

  it('counts a sent inquiry (FR-ADM-24)', async () => {
    await service.submit(base);

    expect(events.happened).toHaveBeenCalledExactlyOnceWith('inquiry');
  });

  it('treats a blank honeypot as absent and still sends', async () => {
    await service.submit({ ...base, website: '' });
    await settle();

    expect(send).toHaveBeenCalledTimes(1);
  });

  describe('consent (NFR-LEGAL-09)', () => {
    const checked = { purpose: 'contact', pageVersionId: 'v-1' };

    it('records the consent against the address and number given', async () => {
      consents.check.mockResolvedValue(checked);

      await service.submit({
        ...base,
        phone: '+49401234567',
        consentVersion: 2,
      });
      await settle();

      expect(consents.check).toHaveBeenCalledWith('contact', 2);
      expect(consents.record).toHaveBeenCalledWith(checked, {
        email: 'jane@example.com',
        phone: '+49401234567',
      });
      expect(send).toHaveBeenCalledTimes(1);
    });

    it('sends nothing when the consent is refused', async () => {
      consents.check.mockRejectedValue(new Error('consent-stale'));

      await expect(service.submit(base)).rejects.toThrow('consent-stale');
      await settle();

      expect(consents.record).not.toHaveBeenCalled();
      expect(send).not.toHaveBeenCalled();
    });

    it('records nothing for a honeypot hit', async () => {
      await service.submit({ ...base, website: 'http://spam.example' });

      expect(consents.check).not.toHaveBeenCalled();
      expect(consents.record).not.toHaveBeenCalled();
    });
  });
});
