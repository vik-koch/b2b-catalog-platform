import { env } from '../../platform/env';
import { dispatcherOver } from '../../platform/mail/mail-dispatcher.fixture';
import { MailText } from '../../platform/mail/mail-text';
import {
  demoMailText,
  demoSharedText,
} from '../../platform/mail/mail-text.fixture';
import { AccountDeletion } from './account-deletion';
import { LastAdminError } from './last-admin-error';
import { UserRow } from './users.service';

const row = (overrides: Partial<UserRow> = {}): UserRow =>
  ({
    id: 'u1',
    email: 'alex@example.com',
    passwordHash: 'stored-hash',
    role: 'user',
    status: 'active',
    ...overrides,
  }) as UserRow;

/** The collaborators, each a spy so the *order* of the calls is observable. */
function build(options: {
  user?: UserRow;
  passwordOk?: boolean;
  anotherAdmin?: boolean;
  mailFails?: boolean;
}) {
  const calls: string[] = [];

  const users = {
    findById: vi.fn(async () => options.user ?? row()),
    // The last-admin rule lives inside the scrub's own transaction now, so
    // this is where the refusal comes from.
    anonymize: vi.fn(async () => {
      if (options.anotherAdmin === false) throw new LastAdminError();
      calls.push('anonymize');
      return row({ status: 'anonymized', email: 'deleted-u1@deleted.invalid' });
    }),
  };
  // What the shop's own notification reports (FR-NOTIF-08): read before the
  // scrub, since afterwards the orders name nobody.
  const orders = {
    count: vi.fn(async () => 3),
    countOpen: vi.fn(async () => 1),
  };
  const passwords = {
    verify: vi.fn(async () => options.passwordOk ?? true),
    unusableHash: vi.fn(async () => 'unusable'),
  };
  const tokens = {
    revokeOutstanding: vi.fn(async () => {
      calls.push('revoke');
    }),
  };
  const mail = {
    send: vi.fn(async (_content: unknown, envelope: { to: string }) => {
      calls.push(`mail:${envelope.to}`);
      if (options.mailFails) throw new Error('smtp is down');
    }),
  };
  // A real dispatcher over that stub: the mails are queued, so a spec reading
  // `calls` has to drain the queue first.
  const dispatcher = dispatcherOver(mail.send);
  const settle = () => dispatcher.flush();

  // The other areas' steps after the scrub commits: the files supplied for
  // this account's orders, which no transaction rolls back.
  const erasure = {
    afterCommit: vi.fn(async () => {
      calls.push('documents');
    }),
  };
  const visitorFiles = {
    remove: vi.fn(async (ids: string[]) => {
      calls.push(`company-document:${ids.join()}`);
      return ids.length;
    }),
  };

  const deletion = new AccountDeletion(
    users as never,
    passwords as never,
    tokens as never,
    dispatcher,
    erasure as never,
    orders,
    demoMailText as MailText,
    demoSharedText,
    visitorFiles as never,
  );

  return {
    deletion,
    users,
    passwords,
    tokens,
    mail,
    erasure,
    visitorFiles,
    calls,
    settle,
  };
}

describe('AccountDeletion', () => {
  it('refuses a wrong password without touching the account', async () => {
    const { deletion, users, mail } = build({ passwordOk: false });

    const result = await deletion.delete('u1', 'wrong');

    expect(result).toEqual({ ok: false, reason: 'wrong-password' });
    expect(users.anonymize).not.toHaveBeenCalled();
    expect(mail.send).not.toHaveBeenCalled();
  });

  // Somebody has to be able to let people back in. The scrub raises it from
  // inside its own transaction, and the page hears a refusal, not a 500.
  it('refuses the last admin', async () => {
    const { deletion, calls } = build({
      user: row({ role: 'admin' }),
      anotherAdmin: false,
    });

    const result = await deletion.delete('u1', 'correct');

    expect(result).toEqual({ ok: false, reason: 'last-admin' });
    // Nothing else ran: no documents removed, no confirmation sent.
    expect(calls).toEqual([]);
  });

  it('lets an admin go while another one remains', async () => {
    const { deletion, users } = build({
      user: row({ role: 'admin' }),
      anotherAdmin: true,
    });

    expect(await deletion.delete('u1', 'correct')).toEqual({ ok: true });
    // The holder's own deletion is their own request, and names nobody else.
    expect(users.anonymize).toHaveBeenCalledWith('u1', 'unusable', {
      reason: 'request',
    });
  });

  /**
   * The write overwrites the address, so it is read first; the mail goes
   * last, so a failed write confirms nothing.
   */
  it('mails the original address after the row has been anonymized', async () => {
    const { deletion, calls, settle } = build({});

    await deletion.delete('u1', 'correct');
    await settle();

    // The documents after the scrub and before the confirmation, which only
    // reports. The shop's notice (FR-NOTIF-08) last: the customer is waiting
    // on a page, nobody on the shop's mail.
    expect(calls).toEqual([
      'anonymize',
      'documents',
      'revoke',
      'mail:alex@example.com',
      `mail:${env.MAIL_STAFF_TO}`,
    ]);
  });

  /**
   * Both messages are attempted, and neither can take the other down: one
   * failing inbox must not swallow a message meant for a different one.
   */
  it('still tells the shop when the customer’s confirmation fails', async () => {
    const { deletion, mail, settle } = build({ mailFails: true });

    await deletion.delete('u1', 'correct');
    await settle();

    expect(mail.send).toHaveBeenCalledTimes(2);
  });

  // The deletion is the request; the mail only reports it.
  it('still deletes when the confirmation cannot be sent', async () => {
    const { deletion, users } = build({ mailFails: true });

    expect(await deletion.delete('u1', 'correct')).toEqual({ ok: true });
    expect(users.anonymize).toHaveBeenCalled();
  });

  it('removes the company’s document once the account is anonymized (FR-AUTH-14)', async () => {
    const { deletion, calls } = build({
      user: row({ companyDocumentId: 'file-1' }),
    });

    await deletion.delete('u1', 'pw');

    expect(calls.indexOf('company-document:file-1')).toBeGreaterThan(
      calls.indexOf('anonymize'),
    );
  });

  it('removes no document where the account had none', async () => {
    const { deletion, visitorFiles } = build({});
    await deletion.delete('u1', 'pw');
    expect(visitorFiles.remove).not.toHaveBeenCalled();
  });

  it('revokes any outstanding password link', async () => {
    const { deletion, tokens } = build({});

    await deletion.delete('u1', 'correct');

    expect(tokens.revokeOutstanding).toHaveBeenCalledWith('u1');
  });
});

describe('AccountDeletion.deleteOnRequest (FR-ADM-23)', () => {
  const admin = { id: 'a1', email: 'admin@example.com' };

  it('runs the same steps, names the admin, and mails only the person', async () => {
    const { deletion, users, calls, settle } = build({});

    expect(
      await deletion.deleteOnRequest('u1', admin, 'consent-withdrawn'),
    ).toEqual({ ok: true });
    await settle();

    // The admin's reason travels to the destruction record (NFR-LEGAL-12).
    expect(users.anonymize).toHaveBeenCalledWith('u1', 'unusable', {
      reason: 'consent-withdrawn',
      by: admin,
    });
    // No closure notice: the shop did it, and that notice says a customer did.
    expect(calls).toEqual([
      'anonymize',
      'documents',
      'revoke',
      'mail:alex@example.com',
    ]);
  });

  it.each([
    ['not-found', undefined, 'u1'],
    ['self-delete', row({ id: 'a1', role: 'admin' }), 'a1'],
    ['closed', row({ status: 'anonymized' }), 'u1'],
    // Declined instead, which removes it and writes its own withdrawal.
    ['pending', row({ status: 'pending' }), 'u1'],
  ] as const)(
    'refuses %s without touching the account',
    async (reason, user, id) => {
      const { deletion, users, calls } = build({ user });
      if (!user) users.findById.mockResolvedValueOnce(undefined as never);

      expect(await deletion.deleteOnRequest(id, admin, 'request')).toEqual({
        ok: false,
        reason,
      });
      expect(users.anonymize).not.toHaveBeenCalled();
      expect(calls).toEqual([]);
    },
  );

  it('deletes a deactivated account', async () => {
    const { deletion, users } = build({ user: row({ status: 'disabled' }) });

    expect(await deletion.deleteOnRequest('u1', admin, 'request')).toEqual({
      ok: true,
    });
    expect(users.anonymize).toHaveBeenCalled();
  });

  it('refuses the last admin', async () => {
    const { deletion } = build({
      user: row({ role: 'admin' }),
      anotherAdmin: false,
    });

    expect(await deletion.deleteOnRequest('u1', admin, 'request')).toEqual({
      ok: false,
      reason: 'last-admin',
    });
  });
});
