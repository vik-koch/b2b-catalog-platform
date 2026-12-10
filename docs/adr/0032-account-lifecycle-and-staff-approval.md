# 0032 — Customer accounts are staff-approved, and self-deletion anonymizes

**Status:** accepted (amended 2026-08-23, 2026-09-09, 2026-12-09) · **Date:** 2026-08-06

## Context

FR-AUTH-01 lets a visitor register, but this is a B2B catalog: a registration is
a request to become a customer, not an account. Prices depend on the tier a
customer is put in (FR-AUTH-05, ADR 0031), and only staff know which tier a
given business belongs in — the relationship is negotiated offline, as it has
been for decades. So there is no self-service path from "filled in a form" to
"sees wholesale prices", and no tier can be inferred from anything the
registrant types.

There is also a third thing that has to be expressible, and it is the one the
shop will use most often after approval: an account that must stop working
_without_ being erased. A colleague leaves; a customer's account is suspected
compromised; a business stops trading. FR-AUTH-06's anonymization is the wrong
tool for all three — it is final, and it destroys the name that the audit trail
and every `approvedBy` reference depend on. What is needed is a switch, and a
switch has to have a defined way back.

That makes an account's _state_ a first-class thing, distinct from its role and
from its tier: a registered-but-not-yet-a-customer account must exist (so the
address is reserved and staff can see the request) while being unable to sign
in. FR-AUTH-06 adds the far end of the same axis — an account the user has
deleted, which must stop working without the row disappearing, because
`audit.actorId` and the `updatedBy` columns across the schema reference
`users.id` and the platform's own invariant is that past orders survive
account deletion.

The second question is what a registration has to _carry_. Approval is a human
decision with two parts, _is this a real customer_ and _which tier_, and an
address answers neither. There is also no back channel: a pending account
cannot sign in, so a manager who needs more information has to leave the app
entirely. The registration form is the only moment the applicant can be asked
anything, which is what settles the payload.

Alternatives considered: a boolean `approved` flag (cannot express the deleted
state, and a second boolean for that admits the nonsense combination of both);
deleting pending registrations outright and treating approval as account
_creation_ (loses the request itself, so a rejected or ignored registration
leaves no trace and the same address can retry endlessly unnoticed); hard
deletion with FK nulling for FR-AUTH-06 (erases who did what from the audit
trail, which NFR-SEC and the sync audit model both depend on).

For the switch specifically: reactivating straight back to `active` (leaves a
dormant password that outlives the reason the account was switched off, and
makes `active` mean two different things depending on how the row got there);
and returning a reactivated account to `pending` (the state means "a
registration nobody has decided on yet", so a real customer would land in the
review queue among new signups — where the staff action on offer is _decline_,
which hard-deletes the row).

## Decision

`users.status` is an enum — `pending | invited | active | disabled |
anonymized` — defaulting to `pending`; a registration carries first name, last
name, phone, a `customerType` of `person | company` and, for a company, its
business registration number; approval by staff sets **`invited`** together with
`approvedAt`, `approvedBy` and an explicitly chosen tier, and sends a
set-your-own-password link (ADR 0034) whose redemption is what makes the account
`active`; staff may switch any approved account (`invited` or `active`) to
**`disabled`**, which replaces its password with an unusable hash, bumps
`tokenVersion` and revokes outstanding links, and may switch it back — to
**`invited`**, never to `active`, with a fresh link sent; self-deletion sets
`anonymized` and tombstones the identifying fields, keeping the row and its
foreign-key references intact.

## Rationale

One enum rather than flags because the states are mutually exclusive by nature
and each transition is a distinct event with a distinct actor: the registrant
creates `pending`, staff create `invited`, the account holder creates `active`
by choosing a password and `anonymized` by leaving. There is no route back from
`anonymized`, and a `pending` account that is never approved simply stays a
visible request.

`disabled` is a separate state rather than a reuse of `pending` or a second
`anonymized`, because it is the only one of the three that is _reversible_ and
the only one that keeps the person's identity intact. Its transitions carry the
weight, not the label: deactivation is three writes, and each answers a
different failure. The status is what login and the guards read. The
`tokenVersion` bump is what matters on the day it is used — somebody who has
just left holds a session cookie good for another seven days, and a status
change alone would not touch it. And the password is replaced with an unusable
hash rather than left dormant, together with revoking any link still out, so
"switched off" means the credential is gone rather than parked.

Reactivation therefore lands on `invited`. This is forced rather than chosen:
once deactivation has retired the password, there is nothing to sign in with,
and `invited` is precisely the existing state for "staff have said yes, no
password yet". It keeps `active` meaning exactly one thing everywhere — an
account holding a password its owner chose — and it means the affordance the
account needs on the way back, the re-sendable invitation, is already there.
Nothing about the approval is revisited: role, tier, `approvedAt` and
`approvedBy` all survive, because none of them stopped being true. The cost is
that switching an account back on needs its owner to act, which is why the
reactivation mail is sent by the same request rather than left as a second
staff click.

`invited` is a state rather than a flag or a derived condition because it
answers a question the other two cannot: staff have decided, and the account
still cannot sign in. It also removes the need for a token to record what it is
_for_ — a link redeemed by an `invited` account sets a first password, one
redeemed by an `active` account replaces an existing one (ADR 0034).

The default is `pending`, the state that _cannot_ sign in. A column default is
what applies when a code path forgets to set the field, so the default has to be
the safe end: forgetting it locks an account out, which is a bug report, while
the opposite would silently hand a stranger a working account. The bootstrap
admin insert therefore names `status = 'active'` explicitly — it is the account
that approves others, so nobody approves it.

Status is enforced in three places, deliberately not one. Login refuses a
non-`active` account, and refuses it exactly the way a wrong password is
refused: a distinct "awaiting approval" message would confirm to anyone that an
address is registered, and the registration mail is where that gets explained —
to the address itself. `JwtAuthGuard` refuses too, because login-time checking
alone would leave an already-issued seven-day session working after an account
is anonymized; the guard already reads the DB row per request for exactly this
class of reason (role changes, `tokenVersion`). `OptionalAuthGuard` treats a
non-`active` session as anonymous instead of rejecting it, since its routes are
the public catalog and must stay open to guests.

The registration fields are chosen by what the approving manager does with them.
The name identifies; the registration number identifies a business against the
records the shop already keeps; the phone number is not identification but
_verification_ — it is what makes a confirming call possible before wholesale
prices are granted. A company **name** is deliberately not collected: the number
is the identifier and resolves to a name in a public registry, so asking for
both invites two spellings of one company. It can be added later without
touching this model.

The number's _format_ is jurisdiction-specific, so it is deployment
configuration (`companyIdInput.formats` in `deployment.json`), never the shared
contract — which enforces only the envelope: required exactly when the type is
`company`, trimmed, length-capped. The value is stored unmasked, so it stays
comparable with whatever the shop already has on file regardless of how it is
displayed, and the deployment's patterns are applied in the API as well as in
the browser, because a rule enforced only client-side is not a rule.

A jurisdiction may accept **several** shapes — a sole trader's ten digits and a
registered company's twelve, a domestic number and a VAT number — so `formats`
is a list, and each entry carries its own pattern, prefix, mask, label and
example. Those cannot be averaged: a prefix is the affordance for the part the
visitor never types and stops being fixed the moment two shapes disagree about
it, and a mask caps entry at its own length, so one mask cannot serve both a
ten- and a twelve-digit number. The field therefore asks _which shape_ first,
and the answer decides prefix, mask and rule. Validity server-side is matching
**any** configured pattern: the picker is an entry aid, the patterns are the
rule. With one configured format nothing is asked and the field is what it
always was.

`approvedBy` is a self-referencing FK with `ON DELETE SET NULL`, not a stored
name: staff accounts are themselves users, and the approver may later be
anonymized. Losing the pointer is acceptable; the audit log carries the durable
record.

Anonymizing rather than deleting is the same argument the platform already
makes about orders, applied to the account itself. The cost is honest: a
tombstoned row keeps a unique-email slot occupied by `deleted-<id>@invalid`, and
"delete my account" means something narrower than a naive reading — which is a
privacy-notice wording problem, not a schema one, since nothing identifying
survives.

## Consequences

- (+) Registration, approval and deletion are one column's transitions, so "may
  this account sign in?" has a single answer in a single place.
- (+) Approval is decidable from the request alone: the manager sees a name, a
  number to verify it on, and a registration number to match, without leaving
  the admin panel or emailing the applicant by hand.
- (+) Audit trails and `updatedBy` references survive account deletion, with no
  FK nulling and no orphan handling anywhere in the schema.
- (+) Offboarding is one click and takes effect at once: no waiting out a
  session's seven days, no password left dormant, no invitation link still live
  in a mailbox.
- (+) Approval is the natural moment to force a deliberate tier choice, which is
  what ADR 0031 needs (there is no default-tier row to fall into).
- (+) No password is ever generated for someone else: staff decide _whether_,
  the account holder decides _when_ and _what_ (ADR 0034).
- (+) Nothing jurisdiction-specific reaches the codebase: a deployment in
  another country configures a different pattern and mask.
- (−) A pending row now holds real personal data, which makes purging a declined
  registration an obligation rather than housekeeping. A pending account has no
  audit references yet, so it can be hard-deleted — staff get that action.
- (−) An approved account can sit `invited` indefinitely if its owner never
  opens the mail, which reads as "approved but absent" in the account list and
  is a state staff have to understand.
- (−) Deactivation is not undo. Switching an account back on cannot restore the
  password it destroyed, so a mis-click costs its owner a trip through the
  set-your-password link — recoverable, but not free. Both directions are
  therefore confirmed in the admin UI, and the confirmation says what it does.
- (−) A reactivated account can sit `invited` indefinitely if its owner never
  opens the mail, which is the same "approved but absent" state an unopened
  first invitation produces, reached by a second route.
- (−) An invitation re-sent to a reactivated account uses the wording of the
  account's origin (approved, or staff-created) rather than of the
  reactivation: nothing records that the account has been round the loop, and
  storing that would be state kept solely to pick an email subject line.
- (−) Every future guard, and any query that lists "users", must remember that
  `pending`, `invited`, `disabled` and `anonymized` rows exist and are not
  customers. The tier account counts already filter on both role and status.
- (−) An unapproved registration occupies its email address indefinitely. There
  is no expiry sweep; if pending rows pile up, that is a staff workflow signal,
  and a cleanup job can be added later without touching this model.
- (−) A user who registers and hears nothing has no in-app way to tell an ignored
  request from a rejected one. That is intentional (see the login rationale) and
  is handled by mail wording, not by the API.

## Amendment — 2026-08-23: anonymization reaches orders and addresses

Orders exist now (ADR 0038), and `config/mail-text.json` and
`config/app-text.json` have been telling a deleting customer since v1.2.0 that
past orders are kept "with your details removed from them". Nothing made that
true. `UsersService.anonymize` becomes a transaction that also deletes the
account's `addresses` rows and scrubs its orders.

**The scrubbed columns are named individually**, because the free-text ones are
the ones that get missed: `contactName`, `contactEmail`, `contactPhone`, the
billing and delivery snapshots, `preferredDate`, `customerNote`, the `tierKey`
snapshot, and `order_items.note`. The note is customer-typed and can perfectly
well read "deliver to Anna, 0170…", so it is personal data sitting on a line
item. `tierKey` goes for the same reason `anonymize()` already nulls
`users.tierId`: it says what this customer was charged, and the stored line
prices carry everything bookkeeping needs.

What survives is the order, its lines, their quantities and their prices —
which is exactly what the privacy page promises and what the obligation
requires. `orders.userId` is `restrict`, never `set null`: users are never hard
deleted, and the tombstone this ADR keeps exists precisely to hold that link.

**A guest order has no self-service erasure path**, and that is a deliberate
deferral rather than an oversight. `userId` is null, so there is nothing to
trigger an erasure from — no account, no session, no login. Until an admin
"scrub this order's contact details" action exists, honouring an erasure request
for a guest order means the operator doing it directly in the database. That is a
_process_ rather than a gap, but it is worth knowing it is the process. Deferred
past iteration 8.

The consequence that is in scope immediately: the privacy page and the account
copy must not promise self-service erasure of guest orders. The wording as it
stands does not — deletion is described on the account page, and "Your rights"
already routes anything else through getting in touch — so the audit's outcome is
that the copy holds, and the guest-order paragraph the page will want is written
in the batch that ships guest checkout, not before the feature exists.

- (−) Anonymization is no longer one table's update. Every future table holding
  customer text — iteration 8's status notes among them — has to be added to it
  by hand, and nothing in the schema forces that.
- (−) A guest's data can only be erased by the operator, directly.

## Amendment — 2026-09-09: switching an account off does not take its password

Deactivation replaced the password with an unusable hash. That was defensible
on its own terms — "switched off" meaning the credential is gone rather than
parked — but it decided a second question by accident, and the second answer
was the wrong one: it made every reactivation an invitation. Somebody switched
off while the shop tidied its customer list came back to a mail announcing that
their account had been switched back on, worded as though it had just been
created, and could not sign in until they had chosen a new password. Two of the
minuses above are that decision showing through: the mis-click that costs its
owner a trip through a link, and the re-sent invitation wearing the wording of
the account's origin because nothing records that it has been round the loop.

So the writes are now two rather than three. The status is what login and the
guards read; the `tokenVersion` bump ends the sessions already in flight; the
stored password is left exactly as it was. Reactivation reads `passwordSetAt`
— a new nullable column, the only thing that can tell a real password from the
stand-in, since the stand-in is a real argon2 hash by design — and lands on
`active` where there is one and `invited` where there is not. Neither direction
sends anything.

What this gives up is the offboarding argument: a colleague who has left keeps
a valid credential against an account that refuses it. The status check is what
holds them out, at the same single place it always was, and the sessions they
held are ended as before. A password that genuinely must not survive is a
password _reset_, which is a separate act and now available at any time — from
the login form by its owner, or from the account screen by staff for somebody
who rang the shop instead of using the form. That staff action replaced the
invitation re-send: one button, and which link goes is decided from the
account's status in the one place the login form decides it too.

- (+) Switching an account off and back on is invisible to its owner, which is
  what it should be: the shop's bookkeeping is not their news.
- (+) The re-sent-invitation wart above is gone rather than documented again —
  there is no reactivation mail to word.
- (+) One way in, whoever asks for it, so the invitation and the reset can no
  longer drift apart.
- (−) A deactivated account holds a live password. Nothing can use it while the
  status says so, but "switched off" no longer implies "credential retired",
  and an operator who wants that has to reset the password as well.
- (−) `passwordSetAt` is a fact the schema now has to keep true: a future code
  path that writes a password without stamping it would send its account back
  round the invitation loop. It fails in the safe direction — the account looks
  password-less, and staff send a link — but it fails silently.
- (−) Accounts deactivated before this release have no password to come back
  to, so they reactivate to `invited` as they always did. That is correct
  rather than a migration gap, and the release notes say so.

## Amendment — 2026-12-09 (v1.16.1): a re-sent invitation is worded for anyone

The wart the last amendment closed was only half of it. A re-sent invitation
still picked its wording from `approvedAt`, and approval, staff creation and the
customer sync all set it, so an account staff made or a sync created was told
its registration had been approved. Nothing in the row says how the account came
about, and storing that would again be state kept to pick a subject line.

So a resend, from the login form or from the account screen, has one wording of
its own that names no origin. The first invitation keeps the two it had.

- (+) No mail claims a history the account does not have.
- (−) A resend no longer reminds the holder whether they applied or were set up;
  the first mail already said it.
