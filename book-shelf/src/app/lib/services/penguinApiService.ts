/**
 * Penguin Random House API Service
 * Fetches book data from the Penguin Random House API
 */

interface PenguinBook {
  isbn: string;
  title: string;
  author: string;
  description?: string;
  coverImage?: string;
  publisher?: string;
  publicationDate?: string;
  pageCount?: number;
  genre?: string;
  language?: string;
}

interface PenguinApiResponse {
  books: PenguinBook[];
  total: number;
  page: number;
}

// Cache to avoid excessive API calls
const requestCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_DURATION = 1000 * 60 * 60; // 1 hour

function getCacheKey(endpoint: string, params: Record<string, any>): string {
  return `${endpoint}:${JSON.stringify(params)}`;
}

function getFromCache(key: string): any | null {
  const cached = requestCache.get(key);
  if (!cached) return null;
  
  const now = Date.now();
  if (now - cached.timestamp > CACHE_DURATION) {
    requestCache.delete(key);
    return null;
  }
  
  return cached.data;
}

function setCache(key: string, data: any): void {
  requestCache.set(key, { data, timestamp: Date.now() });
}

export const penguinApiService = {
  /**
   * Search for books by query
   */
  async searchBooks(
    query: string,
    options: {
      limit?: number;
      offset?: number;
      sort?: 'relevance' | 'publication_date' | 'title';
    } = {}
  ): Promise<PenguinBook[]> {
    const { limit = 20, offset = 0, sort = 'relevance' } = options;

    const cacheKey = getCacheKey('/search', { query, limit, offset, sort });
    const cached = getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const apiKey = process.env.NEXT_PUBLIC_PENGUIN_API_KEY;
      if (!apiKey) {
        console.warn('Penguin API key not configured');
        return [];
      }

      const params = new URLSearchParams({
        apikey: apiKey,
        q: query,
        limit: String(limit),
        offset: String(offset),
        sort: sort,
      });

      const response = await fetch(
        `https://api.penguin.co.uk/books/search?${params}`,
        {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
          },
        }
      );

      if (!response.ok) {
        console.error('Penguin API error:', response.status);
        return [];
      }

      const data = await response.json();
      const books = data.results?.map((book: any) => ({
        isbn: book.isbn || book.isbn13 || '',
        title: book.title || '',
        author: book.author || book.authors?.[0]?.name || 'Unknown',
        description: book.description || book.synopsis || '',
        coverImage: book.cover_image_url || book.image_url || '',
        publisher: book.publisher || '',
        publicationDate: book.publication_date || '',
        pageCount: book.pages || 0,
        genre: book.genre || book.category || '',
        language: book.language || 'English',
      })) || [];

      setCache(cacheKey, books);
      return books;
    } catch (error) {
      console.error('Failed to fetch from Penguin API:', error);
      return [];
    }
  },

  /**
   * Get book details by ISBN
   */
  async getBookByIsbn(isbn: string): Promise<PenguinBook | null> {
    const cacheKey = getCacheKey('/isbn', { isbn });
    const cached = getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const apiKey = process.env.NEXT_PUBLIC_PENGUIN_API_KEY;
      if (!apiKey) {
        console.warn('Penguin API key not configured');
        return null;
      }

      const params = new URLSearchParams({
        apikey: apiKey,
        isbn: isbn,
      });

      const response = await fetch(
        `https://api.penguin.co.uk/books/isbn?${params}`,
        {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
          },
        }
      );

      if (!response.ok) return null;

      const book = await response.json();
      const result: PenguinBook = {
        isbn: book.isbn || book.isbn13 || '',
        title: book.title || '',
        author: book.author || book.authors?.[0]?.name || 'Unknown',
        description: book.description || book.synopsis || '',
        coverImage: book.cover_image_url || book.image_url || '',
        publisher: book.publisher || '',
        publicationDate: book.publication_date || '',
        pageCount: book.pages || 0,
        genre: book.genre || book.category || '',
        language: book.language || 'English',
      };

      setCache(cacheKey, result);
      return result;
    } catch (error) {
      console.error('Failed to fetch book by ISBN:', error);
      return null;
    }
  },

  /**
   * Search books by genre/category
   */
  async getBooksByGenre(
    genre: string,
    options: { limit?: number; offset?: number } = {}
  ): Promise<PenguinBook[]> {
    const { limit = 20, offset = 0 } = options;

    const cacheKey = getCacheKey('/genre', { genre, limit, offset });
    const cached = getFromCache(cacheKey);
    if (cached) return cached;

    try {
      const apiKey = process.env.NEXT_PUBLIC_PENGUIN_API_KEY;
      if (!apiKey) {
        console.warn('Penguin API key not configured');
        return [];
      }

      const params = new URLSearchParams({
        apikey: apiKey,
        genre: genre,
        limit: String(limit),
        offset: String(offset),
      });

      const response = await fetch(
        `https://api.penguin.co.uk/books/genre?${params}`,
        {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
          },
        }
      );

      if (!response.ok) return [];

      const data = await response.json();
      const books = data.results?.map((book: any) => ({
        isbn: book.isbn || book.isbn13 || '',
        title: book.title || '',
        author: book.author || book.authors?.[0]?.name || 'Unknown',
        description: book.description || book.synopsis || '',
        coverImage: book.cover_image_url || book.image_url || '',
        publisher: book.publisher || '',
        publicationDate: book.publication_date || '',
        pageCount: book.pages || 0,
        genre: book.genre || book.category || '',
        language: book.language || 'English',
      })) || [];

      setCache(cacheKey, books);
      return books;
    } catch (error) {
      console.error('Failed to fetch books by genre:', error);
      return [];
    }
  },

  /**
   * Clear cache (useful for testing)
   */
  clearCache(): void {
    requestCache.clear();
  },
};
