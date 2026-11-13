import { Module } from '@nestjs/common';
import { ListingsModule } from '../listings/listings.module.js';
import { FrontendShellService } from './frontend-shell.service.js';
import { SocialController } from './social.controller.js';

@Module({ imports: [ListingsModule], controllers: [SocialController], providers: [FrontendShellService] })
export class SocialModule {}
