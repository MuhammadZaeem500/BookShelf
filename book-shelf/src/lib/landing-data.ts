import type { LucideIcon } from "lucide-react";
import {
  Bell,
  BookOpenCheck,
  Goal,
  LibraryBig,
  Search,
  Share2,
  Users,
} from "lucide-react";

export type Feature = {
  icon: LucideIcon;
  title: string;
  text: string;
  benefit: string;
};

export type HowItWorksStep = {
  number: string;
  icon: LucideIcon;
  title: string;
  text: string;
};

export type Benefit = {
  title: string;
  text: string;
};

export type Genre = {
  name: string;
  slug: string;
  tagline: string;
  description: string;
};

export type SampleBook = {
  title: string;
  author: string;
  isbn: string;
  tone: string;
  genre: string;
  rating: string;
  ratingCount: number;
  status: string;
  description: string;
};

export const features: Feature[] = [
  {
    icon: LibraryBig,
    title: "Track every stage of your reading",
    text: "Move books between Currently Reading, Want to Read, Finished, and Favorites, and update page-by-page progress.",
    benefit:
      "Never lose track of what you’re reading or forget a book recommendation again.",
  },
  {
    icon: BookOpenCheck,
    title: "Reading diary, ratings & reviews",
    text: "Log completion dates, star ratings, and personal reviews in a chronological Reading Diary.",
    benefit:
      "Build a lasting personal archive of every book you’ve experienced and how it moved you.",
  },
  {
    icon: Search,
    title: "Follow authors & discover effortlessly",
    text: "Follow favorite authors, browse genres and trending books, explore personalized recommendations, or search by title, author, genre, date, language, and ISBN.",
    benefit:
      "Always know what to read next based on your taste and favorite writers.",
  },
  {
    icon: Goal,
    title: "Reading goals & weekly stats",
    text: "Set an annual target and track finished, currently reading, and Want to Read counts, plus weekly stats on your Home dashboard.",
    benefit: "Stay motivated and build a consistent reading habit all year long.",
  },
  {
    icon: Users,
    title: "Follow friends & see reading activity",
    text: "Search readers, send or accept friend requests, follow friends, visit profiles, and see what they start, finish, rate, and review in your Activity Feed.",
    benefit:
      "Turn solitary reading into a shared experience with people whose taste you trust.",
  },
  {
    icon: Bell,
    title: "Real-time notifications, day or night",
    text: "Get instant updates about follows, friend requests, and interactions with your reading journey, with light and dark themes across mobile and desktop.",
    benefit:
      "Stay connected to your reading circle in a calm interface tailored to day or night reading.",
  },
];

export const benefits: Benefit[] = [
  {
    title: "Keep your reading life together",
    text: "One calm home for your shelves, reading notes, reviews, and goals.",
  },
  {
    title: "Find books that feel like you",
    text: "Discover by genre and author, and let your shelves shape recommendations.",
  },
  {
    title: "Make reading more social",
    text: "Share progress and celebrate books with friends who get it.",
  },
];

export const howItWorksSteps: HowItWorksStep[] = [
  {
    number: "01",
    icon: Search,
    title: "Build Your Shelves",
    text: "Find books and organize them into the shelves that fit your reading life.",
  },
  {
    number: "02",
    icon: BookOpenCheck,
    title: "Log Progress & Reviews",
    text: "Track pages, celebrate finished books, and keep your thoughts in your diary.",
  },
  {
    number: "03",
    icon: Share2,
    title: "Follow Authors & Friends",
    text: "Discover favorite writers, connect with readers, and reach your goals together.",
  },
];

export const genres: Genre[] = [
  {
    name: "Literary Fiction",
    slug: "literary-fiction",
    tagline: "Character-driven novels and modern classics worth lingering over.",
    description:
      "Literary fiction rewards slow reading. These novels are built on voice, memory, and the quiet decisions that shape a life — the kind of books that stay with you long after the last page.",
  },
  {
    name: "Sci-Fi",
    slug: "sci-fi",
    tagline: "Speculative worlds, big ideas, and stories that stretch the imagination.",
    description:
      "Science fiction asks what happens when technology, society, and human nature change. From philosophical space opera to near-future speculation, these books turn big questions into unforgettable journeys.",
  },
  {
    name: "Mystery",
    slug: "mystery",
    tagline: "Clue-driven puzzles, sharp detectives, and page-turning reveals.",
    description:
      "Mystery novels turn reading into a delicious puzzle. Follow unreliable narrators, examine every clue, and try to solve the case before the final chapter — then find your next favorite sleuth.",
  },
  {
    name: "Philosophy",
    slug: "philosophy",
    tagline: "Timeless questions about how to live, think, and choose.",
    description:
      "Philosophy is reading for a better life. These foundational and accessible works explore ethics, resilience, politics, and the art of paying attention — ideal for readers who like to underline.",
  },
  {
    name: "Biography",
    slug: "biography",
    tagline: "Remarkable lives, told with honesty and depth.",
    description:
      "Biographies and memoirs open a window into lives shaped by art, conviction, and history. Discover the people behind the ideas and movements that changed the world.",
  },
  {
    name: "Romance",
    slug: "romance",
    tagline: "Love stories with wit, longing, and satisfying happily-ever-afters.",
    description:
      "Romance is one of the most joyful and versatile genres. From sharp social comedy to sweeping love stories, these novels celebrate connection, vulnerability, and the courage to choose each other.",
  },
];

export const samples: SampleBook[] = [
  {
    title: "The Remains of the Day",
    author: "Kazuo Ishiguro",
    isbn: "9780679731726",
    tone: "from-[#8C5B3F] to-[#412A25]",
    genre: "Literary Fiction",
    rating: "4.6",
    ratingCount: 42100,
    status: "Want to Read",
    description:
      "A restrained English butler looks back on decades of service and the feelings he never allowed himself to name.",
  },
  {
    title: "The Waves",
    author: "Virginia Woolf",
    isbn: "9780156949606",
    tone: "from-[#A67859] to-[#49352D]",
    genre: "Literary Fiction",
    rating: "4.4",
    ratingCount: 12600,
    status: "Favorite",
    description:
      "Six friends speak their inner lives across a lifetime in Woolf's lyrical, boundary-breaking modernist novel.",
  },
  {
    title: "The Left Hand of Darkness",
    author: "Ursula K. Le Guin",
    isbn: "9780441478125",
    tone: "from-[#637477] to-[#263D48]",
    genre: "Sci-Fi",
    rating: "4.7",
    ratingCount: 35400,
    status: "Currently Reading",
    description:
      "An envoy journeys across a frozen planet where gender and loyalty are fluid in Le Guin's landmark novel.",
  },
  {
    title: "Solaris",
    author: "Stanisław Lem",
    isbn: "9780156027601",
    tone: "from-[#617F91] to-[#1D3040]",
    genre: "Sci-Fi",
    rating: "4.3",
    ratingCount: 22100,
    status: "Want to Read",
    description:
      "A psychologist arrives at a station orbiting a living ocean that turns memory into an impossible encounter.",
  },
  {
    title: "The Name of the Rose",
    author: "Umberto Eco",
    isbn: "9780156001311",
    tone: "from-[#B28347] to-[#583D2B]",
    genre: "Mystery",
    rating: "4.5",
    ratingCount: 38700,
    status: "Finished",
    description:
      "A medieval abbey, a locked library, and a series of murders make this a rich, labyrinthine mystery of ideas.",
  },
  {
    title: "The Thursday Murder Club",
    author: "Richard Osman",
    isbn: "9781984880987",
    tone: "from-[#9A6B54] to-[#49302A]",
    genre: "Mystery",
    rating: "4.2",
    ratingCount: 65800,
    status: "Want to Read",
    description:
      "Four retirees in a peaceful village meet weekly to solve cold cases — until a real murder lands on their doorstep.",
  },
  {
    title: "The Republic",
    author: "Plato",
    isbn: "9780140455113",
    tone: "from-[#B39A6C] to-[#554936]",
    genre: "Philosophy",
    rating: "4.1",
    ratingCount: 18300,
    status: "Currently Reading",
    description:
      "Plato's foundational dialogue asks what justice means and what a good society and a good life require.",
  },
  {
    title: "Meditations",
    author: "Marcus Aurelius",
    isbn: "9780140449334",
    tone: "from-[#8D806B] to-[#37342F]",
    genre: "Philosophy",
    rating: "4.6",
    ratingCount: 55200,
    status: "Favorite",
    description:
      "Private notes from a Roman emperor on discipline, mortality, and staying steady through what you cannot control.",
  },
  {
    title: "The Story of Art",
    author: "E. H. Gombrich",
    isbn: "9780714832470",
    tone: "from-[#B77A54] to-[#55382E]",
    genre: "Biography",
    rating: "4.5",
    ratingCount: 9700,
    status: "Finished",
    description:
      "A lucid, beloved introduction to art history that traces centuries of human creativity in one compelling narrative.",
  },
  {
    title: "Long Walk to Freedom",
    author: "Nelson Mandela",
    isbn: "9780316548182",
    tone: "from-[#6F876D] to-[#293F36]",
    genre: "Biography",
    rating: "4.8",
    ratingCount: 25400,
    status: "Favorite",
    description:
      "Mandela's autobiography recounts his childhood, imprisonment, and the long struggle for a free South Africa.",
  },
  {
    title: "Persuasion",
    author: "Jane Austen",
    isbn: "9780141439686",
    tone: "from-[#B8797D] to-[#58363F]",
    genre: "Romance",
    rating: "4.7",
    ratingCount: 33400,
    status: "Finished",
    description:
      "Anne Elliot gets a second chance at love in Austen's witty, tender novel about regret and quiet constancy.",
  },
  {
    title: "The Time Traveler's Wife",
    author: "Audrey Niffenegger",
    isbn: "9780156029438",
    tone: "from-[#927B91] to-[#3E344B]",
    genre: "Romance",
    rating: "4.3",
    ratingCount: 41600,
    status: "Want to Read",
    description:
      "A love story unspooled across time, where a librarian and an artist try to hold on to each other through every jump.",
  },
];

export const GENRES = genres;
export const SAMPLE_BOOKS = samples;

export function getGenreBySlug(slug: string): Genre | undefined {
  return genres.find((genre) => genre.slug === slug);
}

export function getGenreSlug(name: string): string | undefined {
  return genres.find((genre) => genre.name === name)?.slug;
}

export function getBooksForGenre(name: string): SampleBook[] {
  return samples.filter((book) => book.genre === name);
}
