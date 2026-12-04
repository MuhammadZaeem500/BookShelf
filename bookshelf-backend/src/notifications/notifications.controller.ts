import {
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Query,
  Request,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { NotificationsService } from './notifications.service';

@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  private userId(req: any): string {
    const id = req.user?.sub || req.user?.userId || req.user?.id;
    if (!id) throw new UnauthorizedException();
    return id;
  }

  @Get()
  list(
    @Request() req: any,
    @Query('unread') unread?: string,
    @Query('offset') offset?: string,
    @Query('limit') limit?: string,
  ) {
    return this.notifications.listForUser(this.userId(req), {
      unread: unread === undefined ? undefined : unread === 'true',
      offset: Number.isFinite(Number(offset)) ? Number(offset) : 0,
      limit: Number.isFinite(Number(limit)) ? Number(limit) : 20,
    });
  }

  @Patch('read-all')
  markAllRead(@Request() req: any) {
    return this.notifications.markAllRead(this.userId(req));
  }

  @Delete()
  clearAll(@Request() req: any) {
    return this.notifications.deleteAllForUser(this.userId(req));
  }

  @Patch(':id/read')
  markRead(@Request() req: any, @Param('id') id: string) {
    if (!id) throw new NotFoundException('Notification not found');
    return this.notifications.markOneRead(this.userId(req), id);
  }

  @Delete(':id')
  dismiss(@Request() req: any, @Param('id') id: string) {
    if (!id) throw new NotFoundException('Notification not found');
    return this.notifications.deleteForUser(this.userId(req), id);
  }
}
