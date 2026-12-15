import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Put,
  Delete,
  Param,
  Query,
  UseGuards,
  Request,
  Req,
  BadRequestException,
} from '@nestjs/common';
import { BooksService } from './books.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ReadingStatus } from '@prisma/client';
import { UpdateRecommendationPreferencesDto } from './dto/update-recommendation-preferences.dto';
import { AddWantToReadDto } from './dto/add-want-to-read.dto';

@UseGuards(JwtAuthGuard)
@Controller('books')
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  private extractUserId(req: any): string {
    const userId = req.user?.userId || req.user?.id || req.user?.sub;
    if (!userId) {
      throw new BadRequestException('User ID missing from token');
    }
    return userId;
  }

  @Post('add')
  addBook(
    @Request() req: any,
    @Body()
    dto: {
      bookId?: string;
      title?: string;
      author?: string;
      isbn?: string;
      coverImage?: string;
      genre?: string;
      pageCount?: number;
      status?: ReadingStatus;
      finishedAt?: string;
      rating?: number;
      review?: string;
    },
  ) {
    const userId = this.extractUserId(req);
    return this.booksService.addBookToUser(userId, dto);
  }

  @Post('want-to-read')
  addWantToRead(@Request() req: any, @Body() dto: AddWantToReadDto) {
    return this.booksService.addWantToRead(this.extractUserId(req), dto);
  }

  @Get('genres')
  getGenres() {
    return this.booksService.getAvailableGenres();
  }

  @Get('user-books')
  async getUserBooks(@Request() req: any, @Query('status') status?: ReadingStatus, @Query('favorite') favorite?: string) {
    const parsedStatus = status && Object.values(ReadingStatus).includes(status) ? status : undefined;
    const parsedFavorite = favorite === undefined ? undefined : favorite === 'true';
    return this.booksService.getUserBooks(this.extractUserId(req), { status: parsedStatus, favorite: parsedFavorite });
  }

  @Post('user-books/:bookId/favorite')
  async setFavorite(@Request() req: any, @Param('bookId') bookId: string, @Body('isFavorite') isFavorite = true) {
    return this.booksService.setFavorite(this.extractUserId(req), bookId, Boolean(isFavorite));
  }

  @Get('want-to-read')
  async getWantToRead(@Request() req: any, @Query('limit') limit?: string) {
    const take = limit ? Number.parseInt(limit, 10) : 3;
    const userId = this.extractUserId(req);
    return this.booksService.getWantToRead(userId, take);
  }

  @Get()
  getBookshelf(@Request() req: any) {
    const userId = this.extractUserId(req);
    return this.booksService.getUserBookshelf(userId);
  }

  @Delete(':id')
  async removeBook(@Request() req: any, @Param('id') bookId: string) {
    const userId = this.extractUserId(req);
    return this.booksService.removeUserBook(userId, bookId);
  }

  @Get('recent')
  async getRecentReading(@Request() req: any, @Query('limit') limit?: string) {
    const userId = this.extractUserId(req);
    const take = limit ? Number.parseInt(limit, 10) : 5;
    return this.booksService.getRecentReading(userId, take);
  }

  @Get('search')
  async searchBooks(
    @Request() req: any,
    @Query('q') query?: string, // Global search bar input
    @Query('title') title?: string, // Title filter dropdown
    @Query('author') author?: string, // Author filter dropdown
    @Query('genre') genre?: string, // Genre filter dropdown
    @Query('releaseDate') releaseDate?: string, // Release Date filter
    @Query('language') language?: string, // Language filter
    @Query('isbn') isbn?: string, // ISBN filter
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ) {
    const userId = this.extractUserId(req);
    return this.booksService.advancedSearch({
      userId,
      query,
      title,
      author,
      genre,
      releaseDate,
      language,
      isbn,
      page,
      limit,
    });
  }

  @Get('suggest')
  async suggestBooks(@Request() req: any, @Query('q') query?: string) {
    const userId = this.extractUserId(req);
    return this.booksService.getBookSuggestions(userId, query ?? '');
  }

  @Get('trending')
  async getTrendingSearches() {
    return this.booksService.getTrendingSearches();
  }

  @Get('external/search')
  async searchExternalBooks(
    @Query('q') query?: string,
    @Query('maxResults') maxResults?: string,
    @Query('startIndex') startIndex?: string,
  ) {
    if (!query?.trim()) throw new BadRequestException('Query parameter q is required.');
    return this.booksService.searchExternalBooks(
      query,
      maxResults ? Number(maxResults) : 20,
      startIndex ? Number(startIndex) : 0,
    );
  }

  @Delete('trending/clear')
  async clearTrendingSearches() {
    return this.booksService.clearTrendingSearches();
  }

  @Get('external-search')
  async externalSearch(@Query('q') query: string) {
    if (!query) {
      return [];
    }
    return this.booksService.searchPenguinBooks(query);
  }
  @Get('recommended')
  @UseGuards(JwtAuthGuard)
  async getRecommendedBooks(@Req() req: any, @Query('limit') limit?: string) {
    const userId = req.user.sub || req.user.id;
    const parsed = limit ? Number.parseInt(limit, 10) : 10;
    return this.booksService.getRecommendedBooks(
      userId,
      Number.isInteger(parsed) && parsed > 0 ? parsed : 10,
    );
  }

  @Get('recommendation-preferences')
  getRecommendationPreferences(@Request() req: any) {
    return this.booksService.getRecommendationPreferences(this.extractUserId(req));
  }

  @Put('recommendation-preferences')
  updateRecommendationPreferences(@Request() req: any, @Body() dto: UpdateRecommendationPreferencesDto) {
    return this.booksService.updateRecommendationPreferences(this.extractUserId(req), dto);
  }

  @Patch('recommendation-preferences')
  patchRecommendationPreferences(@Request() req: any, @Body() dto: UpdateRecommendationPreferencesDto) {
    return this.booksService.updateRecommendationPreferences(this.extractUserId(req), dto);
  }
}
