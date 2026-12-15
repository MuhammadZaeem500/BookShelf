import {
  Controller,
  Post,
  Patch,
  Put,
  Get,
  Body,
  Param,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post('log')
  logBook(
    @Request() req: any,
    @Body()
    dto: {
      bookId: string;
      status?: any;
      rating?: number;
      content?: string;
    },
  ) {
    const userId = req.user.userId || req.user.sub || req.user.id;
    return this.reviewsService.logBookWithReview(userId, dto);
  }

  @Put('book/:bookId')
  saveReview(
    @Request() req: any,
    @Param('bookId') bookId: string,
    @Body() dto: { rating?: number; content?: string },
  ) {
    const userId = req.user.userId || req.user.sub || req.user.id;
    return this.reviewsService.saveReview(userId, bookId, dto);
  }

  @Patch(':id')
  updateReview(
    @Request() req: any,
    @Param('id') reviewId: string,
    @Body('content') content: string,
  ) {
    const userId = req.user.userId || req.user.sub || req.user.id;
    return this.reviewsService.updateReview(userId, reviewId, content);
  }

  @Get('diary')
  getUserDiary(@Request() req: any) {
    const userId = req.user.userId || req.user.sub || req.user.id;
    return this.reviewsService.getUserDiary(userId);
  }

  @Get('currently-reading')
  getCurrentlyReading(@Request() req: any) {
    const userId = req.user.userId || req.user.sub || req.user.id;
    return this.reviewsService.getCurrentlyReading(userId);
  }

  @Get('popular')
  getPopularBooks(@Query('limit') limit?: string) {
    const parsedLimit = limit ? Number.parseInt(limit, 10) : 6;
    return this.reviewsService.getPopularBooks(parsedLimit);
  }
}
