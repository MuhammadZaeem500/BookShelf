import { FollowPermission, ReadingStatus } from '@prisma/client';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class PrivacySettingsDto {
  @IsOptional() @IsBoolean() publicProfile?: boolean;
  @IsOptional() @IsIn(['Anyone', 'Only Friends', 'No One', ...Object.values(FollowPermission)])
  whoCanFollow?: string;
  @IsOptional() @IsBoolean() readingActivity?: boolean;
  @IsOptional() @IsBoolean() reviewsVisible?: boolean;
}

export class NotificationSettingsDto {
  @IsOptional() @IsBoolean() newFollowers?: boolean;
  @IsOptional() @IsBoolean() friendActivity?: boolean;
  @IsOptional() @IsBoolean() bookRecommendations?: boolean;
  @IsOptional() @IsBoolean() reviewLikesComments?: boolean;
  @IsOptional() @IsBoolean() emailNotifications?: boolean;
}

export class AppearanceSettingsDto {
  @IsOptional() @IsIn(['light', 'dark', 'system']) theme?: string;
}

export class ReadingPreferencesDto {
  @IsOptional() @IsEnum(ReadingStatus) defaultStatus?: ReadingStatus;
  @IsOptional() @IsArray() @IsString({ each: true }) preferredGenres?: string[];
  @IsOptional() @IsInt() @Min(1) @Max(1000) annualGoal?: number;
}
