import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { ShareCardsController } from './share-cards.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [UsersController, ShareCardsController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
