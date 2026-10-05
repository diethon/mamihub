import { Module } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { MailService } from '../mail/mail.service.js';

@Module({ controllers: [AuthController], providers: [AuthService, MailService] })
export class AuthModule {}
