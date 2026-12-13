import { AuthUser } from '@b2b-catalog-platform/shared/platform';

import { countedVisitor } from './counted-visitor';

const signedIn = (role: AuthUser['role']): AuthUser => ({
  id: 'u',
  email: 'someone@example.com',
  role,
  firstName: null,
  mustChangePassword: false,
});

const firefox =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0';
const iphone =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';

const cubot =
  'Mozilla/5.0 (Linux; Android 13; CUBOT P80) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';

describe('countedVisitor', () => {
  it.each([firefox, iphone, cubot])('counts a browser: %s', (agent) => {
    expect(countedVisitor(null, agent)).toBe(true);
  });

  it('counts a signed-in customer', () => {
    expect(countedVisitor(signedIn('user'), firefox)).toBe(true);
  });

  it.each(['admin', 'manager'] as const)('leaves out a %s', (role) => {
    expect(countedVisitor(signedIn(role), firefox)).toBe(false);
  });

  // Crawlers that render pages run the page's script, so they report too.
  it.each([
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/143.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36 (compatible; Google-InspectionTool/1.0;)',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/143.0.0.0 Safari/537.36',
    'Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)',
    'Mozilla/5.0 (compatible; Baiduspider/2.0; +http://www.baidu.com/search/spider.html)',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/143.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse',
    'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
  ])('leaves out a crawler: %s', (agent) => {
    expect(countedVisitor(null, agent)).toBe(false);
  });

  // Every browser names itself; a request that does not is a script.
  it.each([undefined, '', '   '])('leaves out a nameless sender', (agent) => {
    expect(countedVisitor(null, agent)).toBe(false);
  });
});
