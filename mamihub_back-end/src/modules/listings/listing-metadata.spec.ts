import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { normalizeListingMetadata } from './listing-metadata.js';
import { CreateListingDto, UpdateListingDto } from './listings.dto.js';
import { ListingType, ListingAccessory, UsageDuration, WarrantyStatus } from '../../generated/prisma/enums.js';

const core = { name: 'Ghế ăn cho bé', description: 'Ghế còn tốt và đã vệ sinh sạch sẽ.', price: 100000, categoryId: 'category', condition: 'GOOD', listingType: ListingType.SALE, location: 'Hà Nội', uploadIds: ['upload'] };
describe('listing metadata contract', () => {
  it('accepts an optional detailed address, trims it and allows clearing it', async () => {
    const dto = plainToInstance(CreateListingDto, { ...core, addressLine: '  12 Nguyen Trai  ' });
    expect(await validate(dto)).toEqual([]);
    expect(dto.addressLine).toBe('12 Nguyen Trai');
    expect(plainToInstance(UpdateListingDto, { addressLine: '  ' }).addressLine).toBeNull();
    expect((await validate(plainToInstance(CreateListingDto, { ...core, addressLine: 'x'.repeat(301) }))).length).toBeGreaterThan(0);
    expect((await validate(plainToInstance(CreateListingDto, { ...core, addressLine: 123 }))).length).toBeGreaterThan(0);
  });
  it('accepts existing payloads with omitted optional metadata and explicit nulls', async () => {
    expect(await validate(plainToInstance(CreateListingDto, core))).toEqual([]);
    expect(await validate(plainToInstance(UpdateListingDto, { brand: null, usageDuration: null, hasDefects: null, warrantyExpiresAt: null, accessories: [] }))).toEqual([]);
    expect(normalizeListingMetadata({ listingType: ListingType.SALE })).toMatchObject({ brand: null, hasDefects: null, accessories: [], negotiable: false });
  });
  it.each([{brand:'x'.repeat(101)}, {usageDuration:'3 months'}, {accessories:['INVALID']}, {accessories:[ListingAccessory.BOX,ListingAccessory.BOX]}, {hasDefects:'false'}, {originalPrice:-1}, {negotiable:'yes'}, {warrantyExpiresAt:'2026-02-30'}, {expiresAt:'tomorrow'}, {description:' '}])('rejects invalid metadata %o', async invalid => {
    expect((await validate(plainToInstance(CreateListingDto, {...core,...invalid}))).length).toBeGreaterThan(0);
  });
  it('requires defect details only when defects are declared and clears stale hidden values', () => {
    expect(()=>normalizeListingMetadata({hasDefects:true,defectDescription:' '})).toThrow('Describe the defects');
    expect(normalizeListingMetadata({hasDefects:false,defectDescription:'Old scratch', accessories:[],accessoriesOther:'Old box',warrantyStatus:WarrantyStatus.NONE,warrantyExpiresAt:'2027-01-01'})).toMatchObject({defectDescription:null,accessoriesOther:null,warrantyExpiresAt:null});
  });
  it('preserves structured data and normalizes FREE_EXCHANGE negotiability', () => {
    expect(normalizeListingMetadata({listingType:ListingType.SALE,brand:' IKEA ',model:' ANTILOP ',usageDuration:UsageDuration.UNDER_3_MONTHS,hasDefects:true,defectDescription:' Trầy nhẹ ',accessories:[ListingAccessory.OTHER],accessoriesOther:' Khay ',warrantyStatus:WarrantyStatus.ACTIVE,warrantyExpiresAt:'2027-01-01',negotiable:true})).toMatchObject({brand:'IKEA',model:'ANTILOP',defectDescription:'Trầy nhẹ',accessoriesOther:'Khay',negotiable:true,warrantyExpiresAt:new Date('2027-01-01')});
    expect(normalizeListingMetadata({listingType:ListingType.FREE_EXCHANGE,negotiable:true}).negotiable).toBe(false);
  });
});
