import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class UpdateRecommendationPreferencesDto {
  @IsArray()
  @ArrayMaxSize(25)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  preferredGenres!: string[];

  @IsOptional()
  @IsBoolean()
  prioritizeUnread?: boolean;
}
