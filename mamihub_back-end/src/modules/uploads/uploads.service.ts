import { BadRequestException, ConflictException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { PrismaService } from '../../database/prisma.service.js';

export function imageMime(buffer: Buffer): string | undefined {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return undefined;
}

@Injectable()
export class UploadsService {
  constructor(private readonly db: PrismaService, config: ConfigService) {
    const url = new URL(config.getOrThrow<string>('CLOUDINARY_URL'));
    cloudinary.config({ cloud_name: url.hostname, api_key: decodeURIComponent(url.username), api_secret: decodeURIComponent(url.password), secure: true });
  }
  async upload(userId: string, files: Express.Multer.File[]) {
    if (!files?.length || files.length > 8) throw new BadRequestException('Upload 1–8 images');
    for (const file of files) {
      if (!file.buffer.length || file.size > 5 * 1024 * 1024 || imageMime(file.buffer) !== file.mimetype) throw new BadRequestException('Only JPEG, PNG and WebP images up to 5MB are allowed');
    }
    const saved = [];
    for (const file of files) {
      const image = await new Promise<{ url: string; publicId: string }>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ folder: `mamihub/${userId}`, resource_type: 'image', timeout: 15000 }, (error, result) => {
          if (error || !result) reject(new ServiceUnavailableException('Image upload failed'));
          else resolve({ url: result.secure_url, publicId: result.public_id });
        });
        stream.end(file.buffer);
      });
      try { saved.push(await this.db.upload.create({ data: { ownerId: userId, ...image } })); }
      catch (error) { await cloudinary.uploader.destroy(image.publicId).catch(() => undefined); throw error; }
    }
    return saved;
  }
  async remove(userId: string, id: string) {
    const upload = await this.db.upload.findFirst({ where: { id, ownerId: userId }, include: { _count: { select: { images: true, chatMessages: true, avatars: true } } } });
    if (!upload) throw new NotFoundException('Image not found');
    if (upload._count.images || upload._count.chatMessages || upload._count.avatars) throw new ConflictException('Image is attached to a listing');
    // The FK prevents deleting an upload attached concurrently after this read.
    await this.db.upload.delete({ where: { id } });
    try { await cloudinary.uploader.destroy(upload.publicId); }
    catch {
      await this.db.upload.create({ data: { id: upload.id, ownerId: upload.ownerId, url: upload.url, publicId: upload.publicId } });
      throw new ServiceUnavailableException('Image cleanup failed; retry removing this image');
    }
    return { message: 'Image removed' };
  }
}
