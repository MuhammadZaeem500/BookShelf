import { Controller, Get, Param } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('share-cards')
export class ShareCardsController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':slug')
  getPublicCard(@Param('slug') slug: string) {
    return this.usersService.getPublicFavoriteShareCard(slug);
  }
}
