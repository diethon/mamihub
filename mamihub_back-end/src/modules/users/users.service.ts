import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { addressView, userView } from '../../common/serializers.js';
import type { AddressDto, UpdateUserDto } from './users.dto.js';
import { VietnamLocationsService } from '../locations/vietnam-locations.service.js';

@Injectable()
export class UsersService {
  constructor(private readonly db: PrismaService, private readonly locations: VietnamLocationsService) {}
  async get(id: string, privateView = false) {
    const user = await this.db.user.findFirst({ where: { id, suspendedAt: null } });
    if (!user) throw new NotFoundException('User not found');
    return userView(user, privateView);
  }
  async update(id: string, dto: UpdateUserDto) {
    const { avatarUploadId, ...data } = dto;
    if ((dto.provinceCode !== undefined) !== (dto.wardCode !== undefined)) throw new BadRequestException('Province and ward are required together');
    const structured = dto.provinceCode && dto.wardCode ? await this.locations.validate(dto.provinceCode, dto.wardCode) : undefined;
    const upload = avatarUploadId ? await this.db.upload.findFirst({ where: { id: avatarUploadId, ownerId: id } }) : null;
    if (avatarUploadId && !upload) throw new BadRequestException('Avatar must belong to current user');
    return userView(await this.db.user.update({ where: { id }, data: { ...data, ...(structured ? { ...structured, location: `${structured.wardName}, ${structured.provinceName}` } : {}), ...(upload ? { avatarUploadId: upload.id, avatar: upload.url } : {}) } }), true);
  }
  async addresses(userId: string) { return (await this.db.address.findMany({ where: { userId, deletedAt: null }, orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }, { id: 'asc' }] })).map(addressView); }
  private async addressData(dto: AddressDto) {
    const location = await this.locations.validate(dto.provinceCode, dto.wardCode);
    const formattedAddress = `${dto.addressLine}, ${location.wardName}, ${location.provinceName}`;
    return { ...location, recipientName: dto.recipientName.trim(), phone: dto.phone, addressLine: dto.addressLine,
      address: formattedAddress, formattedAddress, label: dto.label, instructions: dto.instructions,
      quietStart: dto.quietStart, quietEnd: dto.quietEnd, placeId: dto.placeId ?? null, latitude: dto.latitude ?? null, longitude: dto.longitude ?? null };
  }
  async createAddress(userId: string, dto: AddressDto) {
    const data = await this.addressData(dto);
    return this.db.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
      const first = !(await tx.address.count({ where: { userId, deletedAt: null } }));
      const isDefault = first || Boolean(dto.isDefault);
      if (isDefault) await tx.address.updateMany({ where: { userId, isDefault: true }, data: { isDefault: false } });
      return addressView(await tx.address.create({ data: { ...data, userId, isDefault } }));
    });
  }
  async updateAddress(userId: string, id: string, dto: AddressDto) {
    if (!(await this.db.address.count({ where: { id, userId, deletedAt: null } }))) throw new NotFoundException('Address not found');
    const data = await this.addressData(dto);
    return this.db.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
      const current = await tx.address.findFirst({ where: { id, userId, deletedAt: null } });
      if (!current) throw new NotFoundException('Address not found');
      if (dto.isDefault) await tx.address.updateMany({ where: { userId, isDefault: true }, data: { isDefault: false } });
      return addressView(await tx.address.update({ where: { id }, data: { ...data, isDefault: dto.isDefault ?? current.isDefault } }));
    });
  }
  async defaultAddress(userId: string, id: string) {
    return this.db.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
      if (!(await tx.address.count({ where: { id, userId, deletedAt: null } }))) throw new NotFoundException('Address not found');
      await tx.address.updateMany({ where: { userId, isDefault: true }, data: { isDefault: false } });
      return addressView(await tx.address.update({ where: { id }, data: { isDefault: true } }));
    });
  }
  async deleteAddress(userId: string, id: string) {
    return this.db.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
      const current = await tx.address.findFirst({ where: { id, userId, deletedAt: null } });
      if (!current) throw new NotFoundException('Address not found');
      await tx.address.update({ where: { id }, data: { deletedAt: new Date(), isDefault: false } });
      if (current.isDefault) {
        const next = await tx.address.findFirst({ where: { userId, deletedAt: null }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
        if (next) await tx.address.update({ where: { id: next.id }, data: { isDefault: true } });
      }
      return { message: 'Address removed' };
    });
  }
}
