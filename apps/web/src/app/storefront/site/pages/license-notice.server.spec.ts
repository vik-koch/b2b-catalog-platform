import { parseLicenseNotices } from './license-notice';
import { appendOwnedNotices } from './license-notice.server';

const RULE = '-'.repeat(80);

/** The build's file opens and closes with a rule. */
const BUILT = `
${RULE}
Package: slugify
License: "MIT"

Copyright (c) Simeon Velichkov

${RULE}
`;

const LUCIDE = {
  name: 'lucide-static',
  license: 'ISC',
  // Lucide's own file has a short rule of its own, which must not split it.
  text: 'ISC License\n\nCopyright (c) Lucide\n\n---\n\nThe MIT License (MIT)\n',
};

describe('appendOwnedNotices', () => {
  it('adds each owned notice as one more entry after the built ones', () => {
    const notices = parseLicenseNotices(appendOwnedNotices(BUILT, [LUCIDE]));

    expect(notices.map((n) => [n.name, n.license])).toEqual([
      ['slugify', 'MIT'],
      ['lucide-static', 'ISC'],
    ]);
    expect(notices[1].text).toBe(LUCIDE.text.trim());
  });

  it('keeps the built entries whole when the file has no closing rule', () => {
    const notices = parseLicenseNotices(
      appendOwnedNotices(BUILT.trimEnd().replace(/-+$/, ''), [LUCIDE]),
    );

    expect(notices.map((n) => n.name)).toEqual(['slugify', 'lucide-static']);
    expect(notices[0].text).toBe('Copyright (c) Simeon Velichkov');
  });
});
