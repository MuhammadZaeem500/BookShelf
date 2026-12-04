import { bookKey, mapPrhTitle } from './prh.mapper';

// Trimmed from the sample title record in PRH's public API docs
const SAMPLE = {
  isbn: 9780140067484,
  title: 'The Puzzle Palace',
  author: 'James Bamford',
  onsale: '1983-09-29',
  pages: 656,
  language: 'E',
  subjects: [
    {
      code: 'HIS036070',
      description: 'History - United States - 21St Century',
    },
  ],
  _links: [
    {
      rel: 'self',
      href: 'https://api.penguinrandomhouse.com/title/client/Public/domains/PRH.US/titles/9780140067484',
    },
    { rel: 'icon', href: 'https://images.randomhouse.com/cover/9780140067484' },
  ],
};

describe('mapPrhTitle', () => {
  it('maps a documented title record', () => {
    expect(mapPrhTitle(SAMPLE)).toEqual({
      isbn: '9780140067484',
      title: 'The Puzzle Palace',
      author: 'James Bamford',
      coverImage: 'https://images.randomhouse.com/cover/9780140067484',
      genre: 'History',
      pageCount: 656,
      releaseDate: new Date('1983-09-29'),
      language: 'English',
    });
  });

  it('uses the second subject part for fiction', () => {
    const book = mapPrhTitle({
      ...SAMPLE,
      subjects: [{ description: 'Fiction - Fantasy - General' }],
    });
    expect(book?.genre).toBe('Fantasy');
  });

  it('builds the cover URL from the ISBN and drops unusable page counts', () => {
    const book = mapPrhTitle({ ...SAMPLE, _links: [], pages: 0 });
    expect(book?.coverImage).toBe(
      'https://images.penguinrandomhouse.com/cover/9780140067484',
    );
    expect(book?.pageCount).toBeUndefined();
  });

  it('skips records without a usable ISBN or title', () => {
    expect(mapPrhTitle({ ...SAMPLE, isbn: undefined })).toBeNull();
    expect(mapPrhTitle({ ...SAMPLE, title: '' })).toBeNull();
    expect(mapPrhTitle(null)).toBeNull();
  });
});

describe('bookKey', () => {
  it('ignores case and extra spaces', () => {
    expect(bookKey('  Dune ', 'Frank  Herbert')).toBe(
      bookKey('dune', 'frank herbert'),
    );
  });
});
