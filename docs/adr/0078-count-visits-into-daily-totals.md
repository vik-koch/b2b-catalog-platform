# 0078 — Count visits into daily totals, reported by the page

**Status:** accepted (amended 2026-12-13) · **Date:** 2026-12-11

## Context

The owner wants to know how the shop is found and what visitors look for (FR-ADM-24). Asking a
visitor's consent for that is a banner on every first visit, which the shop has avoided so far:
its only consent is for the contact page's map (NFR-LEGAL-03). Counting needs no consent when
nothing is stored on or read from the device and nobody is identified (NFR-LEGAL-15).

Where a visit began is known only in the browser: `document.referrer` and the address's campaign
tag. The server sees the first request, but so do crawlers, link previews and every reload.

Alternatives considered: a hosted analytics service, which brings a third party and a consent;
a self-hosted one (Matomo, Plausible, Umami), which is a service and a database more on the VM;
reading the web tier's access log, which keeps addresses and cannot tell a reload from a visit;
and a table of events, one row per visit, rolled up later.

## Decision

- **The page reports, once it came alive.** After hydration the browser sends the referrer's
  host and the link's `utm_source` and `utm_medium`, nothing else. A reload or a step back is not
  a new visit (the navigation timing's type), and neither is a load from the shop's own pages.
  A page the browser prerendered (an address still being typed) reports when it is shown, and a
  page never shown never reports.
- **The API keeps a total per day, never an event.** One platform table, `daily_counts`, keyed
  by shop day, kind and key, takes one more on each report. It knows no kind; the statistics
  area names them. Staff sessions are read off the cookie and left out, with the same answer.
- **The channel is decided in the API.** A campaign medium names a map listing or an
  advertisement, since both arrive from the search engine's own address. An ad network's click id
  (`gclid`, `msclkid`) names an advertisement too, as the networks tag their links with it
  instead; the page sends which network, never the id. Otherwise a known host names a search
  engine or a social network, any other host is another website, and nothing to go by is a
  direct visit.
- **Searches are counted the same way, and kept for a period.** The results page reports its
  query and how many products it found, for its first page with no filter chosen. The API counts
  the query as the search ran it, and once more among the empty ones when nothing was found. The
  retention sweep deletes these counts after `statistics.searchDays`, 90 by default: a query is
  what a visitor typed and may hold a name.
- **A suggestion counts once, when the visitor is done with it.** The search field reports its
  query on a pick from the suggestions, or on being left while they were shown, never per
  answer: the suggestions follow each pause in typing, and counting each would rank the prefixes
  of a word and list a half-typed one among those that found nothing. Such a report is counted a
  third time among the suggested ones, which gives the report its share.
- **The lists are read to the end by asking for more.** Each list's first read holds the 15 most
  frequent; asking again with a larger limit reads the top that many afresh, beside how many
  queries the list holds. Paging by offset would show a query twice or skip it when today's
  counts reorder the list between two reads.
- **A product or category page reports its opening by its slug**, the only name the storefront
  knows, and the API counts it under the record's id, so a changed slug keeps its count. A link
  or a step within the shop opens a page; a reload or a step back does not, nor a second report
  of the page last reported, as a filter or a page of the listing is no new opening. How often
  each was ordered is read from the orders, not counted, so an order from an external system is
  in it too.
- **Registrations and inquiries are counted as they arrive**, through a platform port the
  statistics answer, as neither is kept to be counted later: an account can be deleted, and an
  inquiry is only mailed. Orders are read from the orders. The first day anything was counted is
  where the report says these figures begin.
- **The report reads days in the shop's time zone**, one by one for a period of up to 31 days
  and in whole weeks beyond, drawn in the admin's own chart.

## Rationale

**A total cannot be traced back.** Nothing in a day's count says which visit added to it, so there
is nothing to erase on an account's deletion and nothing to disclose on request. An event table
would need a sweep to become that, and would hold events in between.

**Only a page that runs counts.** Crawlers and previews fetch the server-rendered page and never
hydrate, so they report nothing, without a list of bots to keep.

**The host and not the address.** A referrer's path can carry what was searched elsewhere. The
host is all the channel needs.

**No new service.** One table and two routes fit the VM; an analytics product would be a second
application to run, update and back up for a page of counts.

## Consequences

- (+) No consent, no third party, no cookie: the privacy policy says what is counted.
- (+) A crawler or a link preview that only reads the HTML is never counted.
- (−) The beacon is public and its figures cannot be checked; a rate limit per address keeps one
  client from filling the totals.
- (−) A visitor whose browser sends no referrer is direct, as are links from apps; a campaign tag
  is the only way to tell those apart.
- (−) A count is of visits begun, not of people: one person on two days is two.

## Amendment — 2026-12-13 (v1.18.0): crawlers that render are told by name

Search engines' crawlers render pages to read them, so their copy hydrates and reports like a
visitor's, without a referrer: they landed in the direct channel and among the openings.
Hydration alone keeps out only the crawlers and previews that read the HTML.

- **The beacons read the user agent** and count nothing when it names a crawler or a
  page-testing tool, or names nothing at all. The answer stays the same, as for staff. The name
  is matched and dropped, never stored, so the counts stay as anonymous as before.
- **A short pattern, not a list of bots.** The search engines' crawlers call themselves
  `…bot/` and link their docs; headless browsers and Lighthouse say so too. A crawler that
  passes as a browser is counted, as it was before.
- (−) The pattern needs a look when a new kind of crawler shows up in the counts.

## Amendment — 2026-12-13 (v1.18.0): a campaign within a source

Two advertisements at one provider shared one source, so the owner could not tell which drew
the visit. The page now also sends `utm_campaign`, and the API counts it beside the source under
a kind of its own, `arrival-campaign`, keyed by channel, source and campaign as a JSON triple:
a source or a campaign may hold a colon, which the `channel:source` key of `arrival` reads as
its end. The source's own total is unchanged, so a campaign is a breakdown of it, never a
second count. A campaign is merged across letter case, as a source is.
