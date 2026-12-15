import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ActivityFeedService } from './activity-feed.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('activities')
@UseGuards(JwtAuthGuard)
export class ActivityFeedController {
  constructor(private readonly activityFeedService: ActivityFeedService) {}

  @Get()
  async getTimeline(
    @Req() req: any,
    @Query('limit') limit?: string,
    @Query('page') page?: string,
    @Query('scope') scope?: string,
  ) {
    const userId = req.user.sub || req.user.id;
    return this.activityFeedService.getTimeline(
      userId,
      limit ? Number.parseInt(limit, 10) : 20,
      page ? Number.parseInt(page, 10) : 1,
      scope === 'me' ? 'me' : 'friends',
    );
  }
}
