import { arrivalSource, campaignOf } from './arrival-channel';

describe('arrivalSource', () => {
  it.each([
    ['www.google.de', 'google'],
    ['google.co.uk', 'google'],
    ['www.bing.com', 'bing'],
    ['duckduckgo.com', 'duckduckgo'],
    ['search.brave.com', 'brave'],
  ])('names the search engine behind %s', (referrerHost, source) => {
    expect(arrivalSource({ referrerHost })).toEqual({
      channel: 'search',
      source,
    });
  });

  it.each([
    ['l.facebook.com', 'facebook'],
    ['t.co', 'x'],
    ['www.linkedin.com', 'linkedin'],
  ])('names the social network behind %s', (referrerHost, source) => {
    expect(arrivalSource({ referrerHost })).toEqual({
      channel: 'social',
      source,
    });
  });

  it('keeps another website by its host, without www', () => {
    expect(arrivalSource({ referrerHost: 'www.cafe-blog.example' })).toEqual({
      channel: 'website',
      source: 'cafe-blog.example',
    });
  });

  it('does not take a lookalike for a search engine', () => {
    expect(arrivalSource({ referrerHost: 'notgoogle.com' }).channel).toBe(
      'website',
    );
  });

  it('tells a map listing from the search engine showing it by its tag', () => {
    expect(
      arrivalSource({
        referrerHost: 'www.google.com',
        source: 'Google',
        medium: 'maps',
      }),
    ).toEqual({ channel: 'map', source: 'google' });
  });

  it('counts an advertisement by its tag', () => {
    expect(
      arrivalSource({ referrerHost: 'www.google.com', medium: 'cpc' }),
    ).toEqual({ channel: 'ad', source: 'google.com' });
  });

  it.each([
    ['google', 'google'],
    ['microsoft', 'microsoft'],
  ] as const)(
    'counts a %s ad click by its click id, from the engine’s address',
    (adNetwork, source) => {
      expect(
        arrivalSource({ referrerHost: 'www.bing.com', adNetwork }),
      ).toEqual({ channel: 'ad', source });
    },
  );

  it('lets a campaign tag decide over a click id', () => {
    expect(
      arrivalSource({ adNetwork: 'google', source: 'google', medium: 'maps' }),
    ).toEqual({ channel: 'map', source: 'google' });
  });

  it('counts a tagged link that sent no address as another website', () => {
    expect(arrivalSource({ source: 'newsletter', medium: 'email' })).toEqual({
      channel: 'website',
      source: 'newsletter',
    });
  });

  it('counts nothing to go by as direct', () => {
    expect(arrivalSource({})).toEqual({ channel: 'direct', source: '' });
  });

  it('takes a host no browser would send as none', () => {
    expect(arrivalSource({ referrerHost: 'not a host' })).toEqual({
      channel: 'direct',
      source: '',
    });
  });
});

describe('campaignOf', () => {
  it('takes the campaign in lower case, so one name is one campaign', () => {
    expect(campaignOf({ campaign: 'Spring-Sale' })).toBe('spring-sale');
  });

  it('is none without a tag', () => {
    expect(campaignOf({})).toBeUndefined();
  });

  // No browser sends them, and they would bloat the stored key.
  it('drops control characters, and is none when nothing else is left', () => {
    expect(campaignOf({ campaign: 'spring\u0000sale' })).toBe('springsale');
    expect(campaignOf({ campaign: '\u0007' })).toBeUndefined();
  });
});
