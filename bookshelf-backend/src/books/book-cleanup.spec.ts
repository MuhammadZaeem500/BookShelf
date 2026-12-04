import { CleanupBook, planCleanup } from './book-cleanup';

let counter = 0;
function book(overrides: Partial<CleanupBook> = {}): CleanupBook {
  counter++;
  return {
    id: `b${counter}`,
    isbn: null,
    googleId: null,
    title: 'Dune',
    author: 'Frank Herbert',
    genre: null,
    language: null,
    description: null,
    releaseDate: null,
    coverImage: 'https://img/cover.jpg',
    pageCount: null,
    createdAt: new Date(`2026-01-${String(counter).padStart(2, '0')}`),
    usage: 0,
    ...overrides,
  };
}

describe('planCleanup duplicates', () => {
  it('groups copies by title + author ignoring case and spacing', () => {
    const plan = planCleanup([
      book({ title: 'Dune', author: 'Frank Herbert' }),
      book({ title: '  dune ', author: 'frank  herbert' }),
      book({ title: 'Dune', author: 'Brian Herbert' }), // different author
    ]);

    expect(plan.groups).toHaveLength(1);
    expect(plan.groups[0].duplicates).toHaveLength(1);
  });

  it('keeps the copy readers already use and fills its gaps from the others', () => {
    const used = book({ usage: 3, coverImage: null, pageCount: null });
    const richer = book({
      usage: 0,
      isbn: '9780441172719',
      coverImage: 'https://img/dune.jpg',
      pageCount: 412,
    });

    const [group] = planCleanup([richer, used]).groups;

    expect(group.survivor.id).toBe(used.id);
    expect(group.duplicates.map((d) => d.id)).toEqual([richer.id]);
    expect(group.inherit).toEqual({
      isbn: '9780441172719',
      coverImage: 'https://img/dune.jpg',
      pageCount: 412,
    });
  });

  it('never overwrites what the survivor already has', () => {
    const keep = book({
      usage: 2,
      pageCount: 300,
      coverImage: 'https://img/a.jpg',
    });
    const other = book({ pageCount: 999, coverImage: 'https://img/b.jpg' });

    const [group] = planCleanup([keep, other]).groups;

    expect(group.inherit).toEqual({});
  });

  it('leaves books without duplicates alone', () => {
    const plan = planCleanup([book({ title: 'A' }), book({ title: 'B' })]);
    expect(plan.groups).toEqual([]);
  });
});

describe('planCleanup missing covers', () => {
  it('removes unused books without a cover, including blank cover strings', () => {
    const none = book({ title: 'No cover', coverImage: null });
    const blank = book({ title: 'Blank cover', coverImage: '   ' });
    const fine = book({ title: 'Fine' });

    const plan = planCleanup([none, blank, fine]);

    expect(plan.remove.map((b) => b.id).sort()).toEqual(
      [none.id, blank.id].sort(),
    );
    expect(plan.keptWithoutCover).toEqual([]);
  });

  it('protects books a reader has on a shelf unless told otherwise', () => {
    const shelved = book({ title: 'Shelved', coverImage: null, usage: 2 });

    const safe = planCleanup([shelved]);
    expect(safe.remove).toEqual([]);
    expect(safe.keptWithoutCover.map((b) => b.id)).toEqual([shelved.id]);

    const forced = planCleanup([shelved], true);
    expect(forced.remove.map((b) => b.id)).toEqual([shelved.id]);
    expect(forced.keptWithoutCover).toEqual([]);
  });

  it('does not remove a book whose duplicate supplies the missing cover', () => {
    const bare = book({ usage: 1, coverImage: null });
    const covered = book({ coverImage: 'https://img/dune.jpg' });

    const plan = planCleanup([bare, covered]);

    expect(plan.groups[0].inherit.coverImage).toBe('https://img/dune.jpg');
    expect(plan.remove).toEqual([]);
    expect(plan.keptWithoutCover).toEqual([]);
  });

  it('counts readers of every merged copy when deciding if a book is in use', () => {
    const a = book({ coverImage: null, usage: 0 });
    const b = book({ coverImage: null, usage: 2 });

    const plan = planCleanup([a, b]);

    expect(plan.remove).toEqual([]);
    expect(plan.keptWithoutCover).toHaveLength(1);
  });
});
