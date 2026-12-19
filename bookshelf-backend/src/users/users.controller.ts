import {
  Controller,
  Get,
  Patch,
  Post,
  Param,
  Body,
  UseGuards,
  Request,
  Query,
  Delete,
  BadRequestException,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UsersService } from './users.service';
import { PrismaService } from '../prisma/prisma.service';
import { ReadingStatus } from '@prisma/client'; // Fixed: use curly braces for enum import
import { AppearanceSettingsDto, NotificationSettingsDto, PrivacySettingsDto, ReadingPreferencesDto } from './dto/settings.dto';
import { FavoriteShareCardDto, UpdateFavoriteShareCardDto } from './dto/favorite-share-card.dto';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly prisma: PrismaService,
  ) {}

  private extractUserId(req: any): string {
    const userId = req.user?.sub || req.user?.userId || req.user?.id;
    if (!userId) throw new BadRequestException('User ID missing from token');
    return userId;
  }

  @Get('me')
  getProfile(@Request() req: any) {
    const userId = this.extractUserId(req);
    return this.usersService.findById(userId);
  }

  @Get('me/stats')
  getStats(@Request() req: any) {
    const userId = this.extractUserId(req);
    return this.usersService.getUserStats(userId);
  }

  @Get('me/followers')
  getFollowers(@Request() req: any) {
    const userId = this.extractUserId(req);
    return this.usersService.getFollowers(userId);
  }

  @Get('me/following')
  getFollowing(@Request() req: any) {
    const userId = this.extractUserId(req);
    return this.usersService.getFollowing(userId);
  }

  @Get('me/stats/weekly')
  getWeeklyStats(@Request() req: any) {
    const userId = this.extractUserId(req);
    return this.usersService.getWeeklyStats(userId);
  }

  @Get('search')
  searchUsers(@Request() req: any, @Query('q') query?: string) {
    const userId = this.extractUserId(req);
    return this.usersService.searchUsers(userId, query ?? '');
  }

  @Get('suggestions')
  getSuggestions(@Request() req: any) {
    const userId = this.extractUserId(req);
    return this.usersService.getSuggestedUsers(userId);
  }

  @Patch('me')
  updateProfile(@Request() req: any, @Body() updateDto: any) {
    const userId = this.extractUserId(req);
    return this.usersService.updateUser(userId, updateDto);
  }

  @Get('me/settings/notifications')
  getNotificationSettings(@Request() req: any) {
    return this.usersService.getNotificationSettings(this.extractUserId(req));
  }

  @Patch('me/settings/notifications')
  updateNotificationSettings(@Request() req: any, @Body() body: NotificationSettingsDto) {
    return this.usersService.updateNotificationSettings(
      this.extractUserId(req),
      {
        newFollowers: body.newFollowers,
        friendActivity: body.friendActivity,
        bookRecommendations: body.bookRecommendations,
        reviewLikesComments: body.reviewLikesComments,
        emailNotifications: body.emailNotifications,
      },
    );
  }

  @Get('me/settings')
  getSettings(@Request() req: any) {
    return this.usersService.getSettings(this.extractUserId(req));
  }

  @Get('me/settings/privacy')
  getPrivacySettings(@Request() req: any) {
    return this.usersService.getPrivacySettings(this.extractUserId(req));
  }

  @Patch('me/settings/privacy')
  updatePrivacySettings(@Request() req: any, @Body() body: PrivacySettingsDto) {
    return this.usersService.updatePrivacySettings(this.extractUserId(req), body);
  }

  @Get('me/settings/appearance')
  getAppearanceSettings(@Request() req: any) {
    return this.usersService.getAppearanceSettings(this.extractUserId(req));
  }

  @Patch('me/settings/appearance')
  updateAppearanceSettings(@Request() req: any, @Body() body: AppearanceSettingsDto) {
    return this.usersService.updateAppearanceSettings(this.extractUserId(req), body);
  }

  @Get('me/settings/reading-preferences')
  getReadingPreferences(@Request() req: any) {
    return this.usersService.getReadingPreferences(this.extractUserId(req));
  }

  @Patch('me/settings/reading-preferences')
  updateReadingPreferences(@Request() req: any, @Body() body: ReadingPreferencesDto) {
    return this.usersService.updateReadingPreferences(this.extractUserId(req), body);
  }

  @Post(':id/follow')
  followUser(@Request() req: any, @Param('id') targetId: string) {
    const userId = this.extractUserId(req);
    return this.usersService.followUser(userId, targetId);
  }

  @Post(':id/unfollow')
  unfollowUser(@Request() req: any, @Param('id') targetId: string) {
    const userId = this.extractUserId(req);
    return this.usersService.unfollowUser(userId, targetId);
  }

  @Get('me/connections')
  getConnections(@Request() req: any, @Query('type') type?: string) {
    if (type !== 'friends' && type !== 'followers' && type !== 'following') {
      throw new BadRequestException('type must be friends, followers or following');
    }
    return this.usersService.getConnections(this.extractUserId(req), type);
  }

  @Get('me/follow-requests')
  getFollowRequests(@Request() req: any) {
    return this.usersService.getFollowRequests(this.extractUserId(req));
  }

  @Post('me/follow-requests/:requestId/accept')
  acceptFollowRequest(@Request() req: any, @Param('requestId') requestId: string) {
    return this.usersService.acceptFollowRequest(this.extractUserId(req), requestId);
  }

  @Post('me/follow-requests/:requestId/decline')
  declineFollowRequest(@Request() req: any, @Param('requestId') requestId: string) {
    return this.usersService.declineFollowRequest(this.extractUserId(req), requestId);
  }

  @Get('me/reading-goal')
  getReadingGoal(@Request() req: any, @Query('year') yearStr?: string) {
    const userId = this.extractUserId(req);
    const year = yearStr ? Number.parseInt(yearStr, 10) : new Date().getFullYear();
    return this.usersService.getReadingGoalStats(userId, year);
  }

  @Get('me/favorites')
  async getFavoriteBooks(@Request() req: any) {
    const userId = this.extractUserId(req);
    return this.usersService.getFavoriteBooks(userId);
  }

  @Post('me/favorites')
  async addFavoriteBook(@Request() req: any, @Body('bookId') bookId: string) {
    const userId = this.extractUserId(req);
    return this.usersService.addFavoriteBook(userId, bookId);
  }

  @Delete('me/favorites/:bookId')
  async removeFavoriteBook(
    @Request() req: any,
    @Param('bookId') bookId: string,
  ) {
    const userId = this.extractUserId(req);
    return this.usersService.removeFavoriteBook(userId, bookId);
  }

  @Post('me/favorites/share-card')
  createFavoriteShareCard(@Request() req: any, @Body() dto: FavoriteShareCardDto) {
    return this.usersService.createFavoriteShareCard(this.extractUserId(req), dto);
  }

  @Get('me/favorites/share-card')
  getFavoriteShareCards(@Request() req: any, @Query('bookId') bookId?: string) {
    return this.usersService.getFavoriteShareCards(this.extractUserId(req), bookId);
  }

  @Patch('me/favorites/share-card/:id')
  updateFavoriteShareCard(@Request() req: any, @Param('id') id: string, @Body() dto: UpdateFavoriteShareCardDto) {
    return this.usersService.updateFavoriteShareCard(this.extractUserId(req), id, dto);
  }

  @Delete('me/favorites/share-card/:id')
  deleteFavoriteShareCard(@Request() req: any, @Param('id') id: string) {
    return this.usersService.deleteFavoriteShareCard(this.extractUserId(req), id);
  }

  @Get('me/diary')
  async getUserDiary(@Request() req: any) {
    const userId = this.extractUserId(req);
    return this.usersService.getUserDiary(userId);
  }

  @Get('me/reviews')
  async getUserReviews(@Request() req: any) {
    const userId = this.extractUserId(req);
    return this.usersService.getUserReviews(userId);
  }

  @Patch('me/books/:bookId/status')
  async updateReadingStatus(
    @Request() req: any,
    @Param('bookId') bookId: string,
    @Body('status') status: ReadingStatus,
    @Body('pagesRead') pagesRead?: number, // 👈 Accept pagesRead here
    @Body('confirmLargeJump') confirmLargeJump?: boolean,
  ) {
    const userId = this.extractUserId(req);

    // 🚀 Fallback: If pagesRead is sent to the status route, update progress directly!
    if (pagesRead !== undefined && pagesRead !== null) {
      return this.usersService.updateReadingProgress(
        userId,
        bookId,
        Number(pagesRead),
        status,
        confirmLargeJump === true,
      );
    }

    return this.usersService.updateUserBookStatus(userId, bookId, status);
  }
  @Get('me/currently-reading')
  async getCurrentlyReading(@Request() req: any) {
    const userId = this.extractUserId(req);
    return this.usersService.getCurrentlyReading(userId);
  }
  // users.controller.ts
  @Get('me/notifications')
  async getNotifications(@Request() req: any) {
    const userId = req.user.userId || req.user.sub; // Adjust based on how your JWT extracts user ID
    return this.usersService.getNotifications(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('me/notifications/read')
  async markNotificationsRead(@Request() req: any) {
    const userId = req.user.userId || req.user.sub;
    return this.usersService.markNotificationsRead(userId);
  }

  @Patch('me/notifications/read-all')
  async markAllNotificationsRead(@Request() req: any) {
    const userId = this.extractUserId(req);
    return this.usersService.markNotificationsRead(userId);
  }

  @Patch('me/notifications/:id/read')
  async markNotificationRead(
    @Request() req: any,
    @Param('id') notificationId: string,
  ) {
    return this.usersService.markNotificationRead(
      this.extractUserId(req),
      notificationId,
    );
  }

  @Delete('me/notifications/:id')
  async deleteNotification(
    @Request() req: any,
    @Param('id') notificationId: string,
  ) {
    return this.usersService.deleteNotification(
      this.extractUserId(req),
      notificationId,
    );
  }

  @Post('me/notifications/seed')
  async seedNotification() {
    // Automatically find the first user in the database to guarantee a valid foreign key
    const user = await this.prisma.user.findFirst();
    if (!user) {
      throw new Error('No users found in database. Please sign up first.');
    }

    return this.prisma.notification.create({
      data: {
        userId: user.id, // Uses a verified existing user ID
        type: 'follow',
        actorName: 'System',
        action: 'signed in successfully at',
        target: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        unread: true,
      },
    });
  }

  @Patch('me/books/:bookId/progress')
  @UseGuards(JwtAuthGuard)
  async updateProgress(
    @Request() req: any,
    @Param('bookId') bookId: string,
    @Body('pagesRead') pagesRead: number,
  ) {
    const userId = req.user?.sub || req.user?.userId || req.user?.id;
    return this.usersService.updateReadingProgress(
      userId,
      bookId,
      Number(pagesRead),
    );
  }
}
