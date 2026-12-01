import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import axios from 'axios';

@Injectable()
export class SearchService {
  constructor(
    @InjectQueue('bookshelf-jobs') private readonly jobsQueue: Queue,
  ) {}

  async searchBooks(query: string) {
    if (!query) return [];

    try {
      const response = await axios.get(`https://openlibrary.org/search.json`, {
        params: {
          q: query,
          limit: 20,
          fields: 'key,title,author_name,isbn,cover_i,number_of_pages_median',
        },
        headers: {
          'User-Agent': 'BookshelfApp/1.0 (zaeem@example.com)',
        },
      });

      const docs = response.data.docs || [];

      const results = docs.map((doc: any) => ({
        googleId: doc.key.replace('/works/', ''), // Unique work ID
        title: doc.title || 'Unknown Title',
        author: doc.author_name ? doc.author_name.join(', ') : 'Unknown Author',
        isbn: doc.isbn ? doc.isbn[0] : null,
        coverImage: doc.cover_i
          ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
          : null,
        pageCount: doc.number_of_pages_median || null,
      }));

      await this.jobsQueue.add(
        'search-performed',
        {
          query: query.trim(),
          resultCount: results.length,
        },
        {
          attempts: 2,
          removeOnComplete: true,
        },
      );

      return results;
    } catch (error) {
      console.error('OPEN_LIBRARY_ERROR:', (error as any)?.message);
      throw new InternalServerErrorException(
        'Failed to fetch books from Open Library',
      );
    }
  }
}