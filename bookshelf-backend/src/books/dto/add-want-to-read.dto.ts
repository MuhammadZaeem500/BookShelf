import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class AddWantToReadDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  author!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  genre?: string;
}
