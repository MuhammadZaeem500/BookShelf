import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log(
    'Seeding 10 comprehensive test books with multi-language and genre support...',
  );

  const books = [
    {
      isbn: '9780735211292',
      title: 'Atomic Habits',
      author: 'James Clear',
      genre: 'Self-Help',
      language: 'English',
      releaseDate: new Date('2018-10-16'),
      description:
        'An easy & proven way to build good habits & break bad ones.',
    },
    {
      isbn: '9780441172719',
      title: 'Dune',
      author: 'Frank Herbert',
      genre: 'Sci-Fi',
      language: 'English',
      releaseDate: new Date('1965-08-01'),
      description:
        'Set on the desert planet Arrakis, Dune is the story of the boy Paul Atreides.',
    },
    {
      isbn: '9781984822178',
      title: 'Normal People',
      author: 'Sally Rooney',
      genre: 'Romance',
      language: 'English',
      releaseDate: new Date('2018-08-28'),
      description: 'An exquisite story about love and complex relationships.',
    },
    {
      isbn: '9781400078771',
      title: 'Never Let Me Go',
      author: 'Kazuo Ishiguro',
      genre: 'Literary Fiction',
      language: 'French',
      releaseDate: new Date('2005-03-03'),
      description: 'A dystopian tragedy set in England.',
    },
    {
      isbn: '9780375703867',
      title: 'White Teeth',
      author: 'Zadie Smith',
      genre: 'Literary Fiction',
      language: 'Urdu',
      releaseDate: new Date('2000-01-25'),
      description: 'A vibrant portrait of multi-ethnic contemporary London.',
    },
    {
      isbn: '9780385542364',
      title: 'The Underground Railroad',
      author: 'Colson Whitehead',
      genre: 'Historical Fiction',
      language: 'English',
      releaseDate: new Date('2016-08-02'),
      description:
        'A chronicle of a young slave’s journeys as she makes a bid for freedom.',
    },
    {
      isbn: '9780385547345',
      title: 'Project Hail Mary',
      author: 'Andy Weir',
      genre: 'Sci-Fi',
      language: 'English',
      releaseDate: new Date('2021-05-04'),
      description:
        'A lone astronaut must save the earth from an existential disaster.',
    },
    {
      isbn: '9780525559473',
      title: 'Educated',
      author: 'Tara Westover',
      genre: 'Biography',
      language: 'English',
      releaseDate: new Date('2018-02-20'),
      description:
        'A memoir about a young girl who, kept out of school, leaves her survivalist family.',
    },
    {
      isbn: '9780525533887',
      title: 'The Midnight Library',
      author: 'Matt Haig',
      genre: 'Fantasy',
      language: 'English',
      releaseDate: new Date('2020-08-13'),
      description:
        'Between life and death there is a library, and within that library, the shelves go on forever.',
    },
    {
      isbn: '9780374533557',
      title: 'Thinking, Fast and Slow',
      author: 'Daniel Kahneman',
      genre: 'Non-Fiction',
      language: 'English',
      releaseDate: new Date('2011-10-25'),
      description:
        'A masterpiece that changes the way we think about thinking.',
    },
  ];

  for (const book of books) {
    await prisma.book.upsert({
      where: { isbn: book.isbn },
      update: {},
      create: book,
    });
  }

  console.log('Successfully seeded 10 test books with languages and genres!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
