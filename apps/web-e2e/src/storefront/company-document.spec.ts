import { randomUUID } from 'node:crypto';
import { APIRequestContext, expect, Page, test } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';

import { localtestEnv, MAILPIT_API } from '../support/localtest';

/**
 * FR-AUTH-14, FR-CART-12, NFR-SEC-11: a company's own document, picked in the
 * form, checked by the shop at once, and attached to the staff mail only.
 * `hafen-espresso` is six to a pack, with a six-piece minimum.
 */

const env = localtestEnv();
const STAFF_INBOX = env['MAIL_STAFF_TO'];

interface Caught {
  readonly ID: string;
  readonly To: readonly { readonly Address: string }[];
}

async function profilePdf(): Promise<Buffer> {
  const doc = await PDFDocument.create();
  doc.addPage();
  return Buffer.from(await doc.save());
}

async function pick(
  page: Page,
  name: string,
  buffer: Buffer,
  mimeType: string,
) {
  await page
    .locator('app-visitor-file-field input[type="file"]')
    .setInputFiles({ name, mimeType, buffer });
}

/** The mails a search finds, once as many as expected have arrived. */
async function mails(
  request: APIRequestContext,
  query: string,
  count: number,
): Promise<Caught[]> {
  let caught: Caught[] = [];
  await expect
    .poll(async () => {
      const res = await request.get(`${MAILPIT_API}/search`, {
        params: { query },
      });
      caught = ((await res.json()) as { messages: Caught[] }).messages;
      return caught.length;
    })
    .toBe(count);
  return caught;
}

async function attachments(
  request: APIRequestContext,
  message: Caught | undefined,
): Promise<string[]> {
  const res = await request.get(`${MAILPIT_API}/message/${message?.ID}`);
  const body = (await res.json()) as {
    Attachments: readonly { FileName: string }[];
  };
  return body.Attachments.map((file) => file.FileName);
}

/** Whichever address form the stack draws: compact where a suggestion
 * provider runs, every field where none does (FR-CART-11). */
async function fillAddress(page: Page): Promise<void> {
  const manually = page.getByRole('button', {
    name: 'Enter the address manually',
  });
  if (await manually.isVisible()) await manually.click();
  await page.getByLabel('Street and number').fill('Hafenstraße 12');
  await page.getByLabel('Postcode').fill('20359');
  await page.getByLabel('City').fill('Hamburg');
}

const to = (address: string) => (message: Caught) =>
  message.To.some((recipient) => recipient.Address === address);

test('a company registers with its document, which only the shop is sent', async ({
  page,
  request,
}) => {
  const email = `e2e-company-doc-${randomUUID()}@example.com`;
  await page.goto('/register');

  await page.getByText('A company', { exact: true }).click();
  await page.locator('#firstName').fill('Ada');
  await page.locator('#lastName').fill('Lovelace');
  await page.locator('#companyRegistrationId').fill('DE123456789');
  await page.locator('#companyName').fill('Nordwerk AG');
  await page.locator('#email').fill(email);
  await page.locator('#phone').fill('4012345678');

  // Refused the moment it is picked, with the reason, not after the form.
  await pick(page, 'Profil.pdf', Buffer.from('just text'), 'application/pdf');
  await expect(page.getByRole('alert')).toContainText('not a PDF, JPEG or PNG');

  await pick(page, 'Firmenprofil.pdf', await profilePdf(), 'application/pdf');
  await expect(page.getByText('Firmenprofil.pdf')).toBeVisible();

  await page.getByRole('button', { name: 'Request an account' }).click();
  await expect(page.getByRole('heading', { name: 'Thank you' })).toBeVisible();

  const caught = await mails(request, email, 2);
  expect(await attachments(request, caught.find(to(STAFF_INBOX)))).toEqual([
    'Firmenprofil.pdf',
  ]);
  expect(await attachments(request, caught.find(to(email)))).toEqual([]);
});

test('a guest orders for a company with its document, and the link opens it', async ({
  page,
  request,
}) => {
  const email = `e2e-order-doc-${randomUUID()}@example.com`;
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('cart'));
  await page.goto('/product/hafen-espresso');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.goto('/checkout');

  await page.getByText('A company', { exact: true }).click();
  await page.locator('#party-companyId').fill('DE123456789');
  await page.locator('#party-companyName').fill('Nordwerk AG');
  await page.locator('#contact-name').fill('Ada Lovelace');
  await page.locator('#contact-email').fill(email);
  await page.locator('#contact-phone').fill('4012345678');
  await fillAddress(page);

  await pick(page, 'Nordwerk.pdf', await profilePdf(), 'application/pdf');
  await expect(page.getByText('Nordwerk.pdf')).toBeVisible();

  await page.getByRole('button', { name: 'Review and send' }).click();
  // Read back with the party it belongs to, before anything is sent.
  await expect(page.getByText(/Nordwerk\.pdf/)).toBeVisible();
  await page
    .getByRole('button', { name: 'Order with obligation to pay' })
    .click();

  const confirmation = await page
    .getByText(/Your order request is/)
    .innerText();
  const reference = /\b(CK\d{6}-\d{4})\b/.exec(confirmation)?.[1] ?? '';
  expect(reference).not.toBe('');

  const caught = await mails(request, reference, 2);
  expect(await attachments(request, caught.find(to(STAFF_INBOX)))).toContain(
    'Nordwerk.pdf',
  );
  expect(await attachments(request, caught.find(to(email)))).not.toContain(
    'Nordwerk.pdf',
  );

  // The mailed link lists it beside the shop's own documents.
  const receipt = await request.get(
    `${MAILPIT_API}/message/${caught.find(to(email))?.ID}`,
  );
  const { HTML } = (await receipt.json()) as { HTML: string };
  const tokenPath = /\/orders\/[\w-]+/.exec(HTML)?.[0] ?? '';
  await page.context().clearCookies();
  await page.goto(tokenPath);
  await expect(
    page.getByRole('link', { name: /Company document/ }),
  ).toBeVisible();
});
