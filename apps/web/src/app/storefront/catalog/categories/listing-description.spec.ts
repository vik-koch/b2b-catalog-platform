import { listingDescription } from './listing-description';

const named = (...names: string[]) => names.map((name) => ({ name }));

describe('listingDescription', () => {
  it('names the subcategories of a category that has them', () => {
    expect(
      listingDescription('Pipettes', {
        subcategories: named('Tips', 'Serological'),
        items: named('Tip 10 µl'),
      }),
    ).toBe('Pipettes: Tips, Serological');
  });

  it('names the products on the lowest level', () => {
    expect(
      listingDescription('Tips', {
        subcategories: [],
        items: named('Tip 10 µl', 'Tip 200 µl'),
      }),
    ).toBe('Tips: Tip 10 µl, Tip 200 µl');
  });

  it('says nothing for an empty category', () => {
    expect(
      listingDescription('Tips', { subcategories: [], items: [] }),
    ).toBeUndefined();
  });

  // A product name is text, not markup.
  it('keeps a name that holds a "<"', () => {
    expect(
      listingDescription('Tubes', {
        subcategories: [],
        items: named('Tube <5 ml', 'Tube 10 ml>'),
      }),
    ).toBe('Tubes: Tube <5 ml, Tube 10 ml>');
  });

  it('is cut to what a result shows', () => {
    const description = listingDescription('Tips', {
      subcategories: [],
      items: named(...Array.from({ length: 40 }, (_, i) => `Tip ${i}`)),
    });
    expect(description?.length).toBeLessThanOrEqual(160);
    expect(description?.endsWith('…')).toBe(true);
  });
});
