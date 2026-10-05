import { Controller, Delete, Param, Post, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/auth.js';
import type { AuthUser } from '../../common/auth.js';
import { UploadsService } from './uploads.service.js';

@ApiTags('Uploads') @ApiBearerAuth() @Controller('uploads/images')
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}
  @Post() @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { files: { type: 'array', items: { type: 'string', format: 'binary' } } } } })
  @UseInterceptors(FilesInterceptor('files', 8, { limits: { fileSize: 5 * 1024 * 1024, files: 8, fields: 0 } }))
  upload(@CurrentUser() user: AuthUser, @UploadedFiles() files: Express.Multer.File[]) { return this.uploads.upload(user.id, files); }
  @Delete(':id') remove(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.uploads.remove(user.id, id); }
}
