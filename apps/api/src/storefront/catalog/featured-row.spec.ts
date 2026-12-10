import { drawFeaturedRow, shuffled } from './featured-row';

describe('shuffled', () => {
  it('keeps every item exactly once', () => {
    const items = ['a', 'b', 'c', 'd', 'e'];
    expect([...shuffled(items)].sort()).toEqual(items);
  });

  it('leaves the input alone', () => {
    const items = ['a', 'b', 'c'];
    shuffled(items, () => 0);
    expect(items).toEqual(['a', 'b', 'c']);
  });

  it('moves the leading items, so the featured ones have no fixed place', () => {
    // Always picking the first remaining slot rotates the head to the tail.
    expect(shuffled(['f1', 'f2', 'r1', 'r2'], () => 0)).toEqual([
      'f2',
      'r1',
      'r2',
      'f1',
    ]);
  });

  it('answers an empty row with an empty row', () => {
    expect(shuffled([])).toEqual([]);
  });
});

describe('drawFeaturedRow', () => {
  const featured = ['f1', 'f2', 'f3', 'f4', 'f5'];
  const others = ['o1', 'o2', 'o3', 'o4', 'o5'];
  const kinds = (row: string[]) => ({
    featured: row.filter((id) => id.startsWith('f')).length,
    others: row.filter((id) => id.startsWith('o')).length,
  });

  it('gives the featured products the places the deployment sets', () => {
    expect(kinds(drawFeaturedRow(featured, others, 2))).toEqual({
      featured: 2,
      others: 3,
    });
  });

  it('takes every place for them by default', () => {
    expect(kinds(drawFeaturedRow(featured, others, 5))).toEqual({
      featured: 5,
      others: 0,
    });
  });

  it('leaves them out where the deployment gives them none', () => {
    expect(kinds(drawFeaturedRow(featured, others, 0))).toEqual({
      featured: 0,
      others: 5,
    });
  });

  it('fills places the featured products leave open from the rest', () => {
    expect(kinds(drawFeaturedRow(['f1'], others, 4))).toEqual({
      featured: 1,
      others: 4,
    });
  });

  it('fills places the rest leave open from the featured products', () => {
    expect(kinds(drawFeaturedRow(featured, ['o1'], 1))).toEqual({
      featured: 4,
      others: 1,
    });
  });

  it('draws what there is where five cannot be shown', () => {
    expect([...drawFeaturedRow(['f1'], ['o1'], 3)].sort()).toEqual([
      'f1',
      'o1',
    ]);
  });

  it('takes the head of each pool, which the query drew at random', () => {
    expect([...drawFeaturedRow(featured, others, 2)].sort()).toEqual([
      'f1',
      'f2',
      'o1',
      'o2',
      'o3',
    ]);
  });
});
