import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

export class TestValidationDto {
  @ApiProperty({ example: 'Ali' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 30 })
  @IsInt()
  @Min(1)
  age!: number;
}
