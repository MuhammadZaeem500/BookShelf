import { IsBoolean, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class FavoriteShareCardDto {
  @IsUUID()
  bookId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class UpdateFavoriteShareCardDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;

  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;
}
