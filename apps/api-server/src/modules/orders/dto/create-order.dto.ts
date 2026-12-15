import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsObject, IsOptional, IsString } from 'class-validator';

export class CreateOrderDto {
  @ApiProperty()
  @IsString()
  eventId: string;

  @ApiProperty({
    required: false,
    description: 'LIFF/LINE attendee id (`line_<LINE userId>`) or demo `user_demo`',
  })
  @IsString()
  @IsOptional()
  userId?: string;

  @ApiProperty({ enum: ['pending', 'confirmed', 'cancelled'], required: false })
  @IsString()
  @IsOptional()
  status?: string;

  @ApiProperty({
    required: false,
    type: 'object',
    additionalProperties: true,
    description:
      'Registration payload (session, tickets map, settlement: free | pay_on_site)',
  })
  @IsObject()
  @IsOptional()
  data?: Record<string, unknown>;

  @ApiProperty({
    required: false,
    description:
      'When true, confirm the order and issue tickets immediately (no online payment)',
  })
  @IsBoolean()
  @IsOptional()
  issueTickets?: boolean;
}
