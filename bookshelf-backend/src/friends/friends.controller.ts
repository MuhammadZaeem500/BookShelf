import {
  Controller,
  Post,
  Get,
  Param,
  Query,
  Body,
  Request,
  UseGuards,
} from '@nestjs/common';
import { FriendsService } from './friends.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('friends')
export class FriendsController {
  constructor(private readonly friendsService: FriendsService) {}

  @Get('search-users')
  searchUsers(@Request() req: any, @Query('q') query: string) {
    const userId = req.user.userId || req.user.sub || req.user.id;
    return this.friendsService.searchUsers(userId, query);
  }

  @Post('request/:receiverId')
  sendRequest(@Request() req: any, @Param('receiverId') receiverId: string) {
    const userId = req.user.userId || req.user.sub || req.user.id;
    return this.friendsService.sendRequest(userId, receiverId);
  }

  @Post('respond/:requestId')
  respondToRequest(
    @Request() req: any,
    @Param('requestId') requestId: string,
    @Body('accept') accept: boolean,
  ) {
    const userId = req.user.userId || req.user.sub || req.user.id;
    return this.friendsService.respondToRequest(userId, requestId, accept);
  }

  @Get()
  getFriends(@Request() req: any) {
    const userId = req.user.userId || req.user.sub || req.user.id;
    return this.friendsService.getFriends(userId);
  }

  @Get('requests/pending')
  getPendingRequests(@Request() req: any) {
    const userId = req.user.userId || req.user.sub || req.user.id;
    return this.friendsService.getPendingRequests(userId);
  }

  @Get('profile/:userId')
  getUserProfile(@Request() req: any, @Param('userId') targetUserId: string) {
    const viewerId = req.user.userId || req.user.sub || req.user.id;
    return this.friendsService.getUserProfile(viewerId, targetUserId);
  }
}
