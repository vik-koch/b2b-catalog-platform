import { AdminOrderDetail } from '@b2b-catalog-platform/shared/core/ordering';
import { MoneyFormat, SharedText } from '@b2b-catalog-platform/shared/platform';

import { MailContent } from '../../../platform/mail/mail-layout';
import { MailText } from '../../../platform/mail/mail-text';
import { sharedOrderingText } from '../ordering-text';
import { orderMailItem, orderMailTotal } from './order-items';
import { orderingMail } from './ordering-mail-text';

/** Sent to the shop when an order request arrives (FR-NOTIF-05), linking to
 * the admin view. It repeats what a manager decides on before opening
 * anything, as it is read on a phone: who, who to ring, how, and how much. */
export function newOrderMail(
  order: AdminOrderDetail,
  currency: MoneyFormat,
  text: MailText,
  common: SharedText,
  /** The attached company document's name (FR-CART-12). */
  companyDocument?: string,
): MailContent {
  const t = orderingMail(text).newOrder;
  const names = sharedOrderingText(common).order;
  const staff = orderingMail(text).orders;
  const party = order.party.registrationId
    ? `${order.party.name} · ${order.party.registrationId}`
    : order.party.name;

  return {
    subject: `${t.subject} · ${order.reference}`,
    preheader: t.preheader,
    heading: t.heading,
    paragraphs: [t.body],
    rows: [
      { label: names.reference, value: order.reference },
      // A guest order says so rather than leaving the row blank: "no account"
      // is a fact about the order, and it decides how the price was quoted.
      { label: staff.account, value: order.customerEmail ?? staff.guest },
      {
        // Name, phone and address, in the order a manager uses them.
        // The address is not repeated from the account row: a guest order has
        // no account, and then this is the only way back to the customer.
        label: names.contact,
        value: [
          order.contact.name,
          order.contact.phone,
          order.contact.email,
        ].join(' · '),
      },
      { label: names.invoicedTo, value: party },
      ...(companyDocument
        ? [{ label: t.documentLabel, value: companyDocument }]
        : []),
      {
        label: sharedOrderingText(common).fulfilment.label,
        value: order.pickup
          ? `${sharedOrderingText(common).fulfilment.pickup} · ${order.pickup.name}`
          : sharedOrderingText(common).fulfilment.delivery,
      },
      {
        label: names.payment,
        value: {
          'bank-transfer': staff.paymentMethods.transfer,
          'card-later': staff.paymentMethods.card,
          cash: staff.paymentMethods.cash,
        }[order.paymentMethod],
      },
      {
        label: names.total,
        value: orderMailTotal(order, currency, common),
      },
    ],
    itemsHeading: staff.items,
    // Staff read every line's rate, shared or not: it is what a line
    // reconciles against the shop's own invoice by.
    items: order.lines.map((line) =>
      orderMailItem(line, currency, common, order.taxBasis !== 'none'),
    ),
    action: { label: t.action, path: `/admin/orders/${order.reference}` },
  };
}
