import { Module } from '@nestjs/common';
import { CategoriesService } from './categories.service.js';
import { CategoriesController, AdminCategoriesController } from './categories.controller.js';
@Module({ providers: [CategoriesService], controllers: [CategoriesController, AdminCategoriesController] })
export class CategoriesModule {}
