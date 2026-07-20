import { IsNotEmpty, IsString } from 'class-validator';

export class SendReplyDto {
  @IsString()
  @IsNotEmpty()
  reply: string;
}
