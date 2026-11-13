import { ListingsService } from './listings.service.js';
import type { PrismaService } from '../../database/prisma.service.js';
import type { VietnamLocationsService } from '../locations/vietnam-locations.service.js';
import { CreateListingDto, UpdateListingDto } from './listings.dto.js';
import { validate } from 'class-validator';
import { Prisma } from '../../generated/prisma/client.js';
vi.mock('../../common/serializers.js',()=>({ productView: (value: unknown)=>value }));
const core = {name:'Ghế ăn cho bé',description:'Ghế còn tốt và sạch sẽ.',price:100000,categoryId:'category',condition:'GOOD',listingType:'SALE',location:'Hà Nội',uploadIds:['upload']} satisfies CreateListingDto;
function fixture(previous: object | null = null, activeListingsCount = 0, userPlan: 'BASIC' | 'PLUS' = 'BASIC') {
  const tx={listing:{findFirst:vi.fn().mockResolvedValue(previous),count:vi.fn().mockResolvedValue(activeListingsCount),create:vi.fn().mockImplementation(({data}: {data: object})=>Promise.resolve(data)),updateMany:vi.fn().mockResolvedValue({count:1}),update:vi.fn().mockImplementation(({data}: {data: object})=>Promise.resolve({id:'listing',...data})),findUniqueOrThrow:vi.fn().mockResolvedValue({id:'listing'})},category:{findFirst:vi.fn().mockResolvedValue({id:'category'})},orderItem:{count:vi.fn().mockResolvedValue(0)},exchangeRequest:{count:vi.fn().mockResolvedValue(0)},upload:{findMany:vi.fn().mockResolvedValue([{id:'upload',url:'/image',publicId:'owned'}])},listingImage:{deleteMany:vi.fn(),createMany:vi.fn()}};
  const db={$transaction:vi.fn().mockImplementation((operation:(transaction:typeof tx)=>Promise<unknown>)=>operation(tx)),listing:{count:vi.fn().mockResolvedValue(activeListingsCount)}};
  const subscriptions = {
    syncUserPlan: vi.fn().mockResolvedValue({
      plan: userPlan,
      isGracePeriod: false,
      daysRemaining: userPlan === 'PLUS' ? 30 : undefined,
      lockedListingsCount: 0,
    }),
  };
  // Minimal transaction doubles isolate database writes while exercising the real save service.
  return {tx,db,subscriptions,service:new ListingsService(db as unknown as PrismaService,{} as VietnamLocationsService, subscriptions as any)};
}
describe('listing save metadata and existing business rules',()=>{
  it('preserves existing quantity limits and rejects invalid baselines', async () => {
    expect(await validate(Object.assign(new UpdateListingDto(), { stock: 1, expectedStock: 0 }))).toHaveLength(0);
    expect((await validate(Object.assign(new CreateListingDto(), { ...core, stock: 0 }))).some(error => error.property === 'stock')).toBe(true);
    for (const stock of [-1, 0, 1.5, 1000]) expect((await validate(Object.assign(new UpdateListingDto(), { stock }))).some(error => error.property === 'stock')).toBe(true);
    expect((await validate(Object.assign(new UpdateListingDto(), { expectedStock: -1 }))).some(error => error.property === 'expectedStock')).toBe(true);
  });
  it('keeps allocated item type and checks the editor inventory baseline', async () => {
    const {tx,service}=fixture({...core,id:'listing',sellerId:'seller',status:'ACTIVE',stock:2});
    tx.orderItem.count.mockResolvedValue(1);
    await expect(service.save('seller',{listingType:'FREE_EXCHANGE',price:0},'listing')).rejects.toThrow('allocated');
    await expect(service.save('seller',{stock:3},'listing')).rejects.toThrow('Reload');
    await expect(service.save('seller',{stock:3,expectedStock:3},'listing')).rejects.toThrow('changed');
    await service.save('seller',{stock:3,expectedStock:2},'listing');
    expect(tx.listing.updateMany).toHaveBeenCalledWith({where:expect.objectContaining({stock:2,sellerId:'seller'}),data:expect.objectContaining({stock:3})});
    expect(tx.listing.updateMany.mock.calls.at(-1)?.[0].data).not.toHaveProperty('expectedStock');
  });
  it('reports conditional update failure as a conflict without changing images', async () => {
    const {tx,service}=fixture({...core,id:'listing',sellerId:'seller',status:'ACTIVE',stock:2});
    tx.listing.updateMany.mockResolvedValue({count:0});
    await expect(service.save('seller',{stock:1,expectedStock:2},'listing')).rejects.toMatchObject({status:409});
    expect(tx.listingImage.deleteMany).not.toHaveBeenCalled();
  });
  it.each(['P2034','P2025'])('sanitizes %s and never retries absolute edits', async code => {
    const {db,service}=fixture();
    db.$transaction.mockRejectedValue(new Prisma.PrismaClientKnownRequestError('private database detail',{code,clientVersion:'test'}));
    await expect(service.save('seller',{name:'Valid edit'},'listing')).rejects.toMatchObject({status:409,message:'Listing changed; reload before editing'});
    expect(db.$transaction).toHaveBeenCalledTimes(1);
  });
  it('saves a detailed address and preserves or clears it on owner PATCH', async () => {
    const created = fixture();
    await created.service.save('seller', { ...core, addressLine: '12 Nguyen Trai' });
    expect(created.tx.listing.create).toHaveBeenCalledWith({ data: expect.objectContaining({ addressLine: '12 Nguyen Trai' }) });
    const edited = fixture({ ...core, id: 'listing', status: 'ACTIVE', addressLine: '12 Nguyen Trai' });
    await edited.service.save('seller', { name: 'Ghe an cho be' }, 'listing');
    expect(edited.tx.listing.updateMany).toHaveBeenLastCalledWith({ where: expect.objectContaining({ id: 'listing', sellerId: 'seller' }), data: expect.not.objectContaining({ addressLine: expect.anything() }) });
    await edited.service.save('seller', { addressLine: null }, 'listing');
    expect(edited.tx.listing.updateMany).toHaveBeenLastCalledWith({ where: expect.objectContaining({ id: 'listing', sellerId: 'seller' }), data: expect.objectContaining({ addressLine: null }) });
  });
  it('saves optional metadata through the existing moderated listing flow and owned uploads',async()=>{
    const {tx,service}=fixture();await service.save('seller',{...core,brand:' IKEA ',model:'ANTILOP',hasDefects:true,defectDescription:'Trầy nhẹ',negotiable:true});
    expect(tx.listing.create).toHaveBeenCalledWith({data:expect.objectContaining({sellerId:'seller',brand:'IKEA',model:'ANTILOP',hasDefects:true,defectDescription:'Trầy nhẹ',negotiable:true,status:'PENDING'})});
    expect(tx.upload.findMany).toHaveBeenCalledWith({where:{id:{in:['upload']},ownerId:'seller'}});
  });
  it('preserves omitted PATCH metadata and clears explicit nulls',async()=>{
    const previous={...core,id:'listing',sellerId:'seller',status:'ACTIVE',brand:'IKEA',model:'ANTILOP',hasDefects:true,defectDescription:'Trầy nhẹ'};
    const {tx,service}=fixture(previous);await service.save('seller',Object.assign(new UpdateListingDto(),{name:'Ghế ăn còn tốt',model:null}),'listing');
    expect(tx.listing.updateMany).toHaveBeenCalledWith({where:expect.objectContaining({id:'listing',sellerId:'seller'}),data:expect.objectContaining({brand:'IKEA',model:null,defectDescription:'Trầy nhẹ',status:'PENDING'})});
    expect(tx.listing.findFirst).toHaveBeenCalledWith({where:{id:'listing',sellerId:'seller',deletedAt:null}});
  });
  it('requires zero for giveaways and positive SALE prices',async()=>{
    await expect(fixture().service.save('seller',{...core,price:0})).rejects.toThrow('SALE requires');
    await expect(fixture().service.save('seller',{...core,listingType:'FREE_EXCHANGE'})).rejects.toThrow('FREE_EXCHANGE');
    const {tx,service}=fixture();await service.save('seller',{...core,listingType:'FREE_EXCHANGE',price:0,negotiable:true});
    expect(tx.listing.create).toHaveBeenCalledWith({data:expect.objectContaining({price:0,negotiable:false})});
  });
  it('rejects ownership and image violations before writing',async()=>{
    const foreign=fixture();await expect(foreign.service.save('other',new UpdateListingDto(),'listing')).rejects.toThrow('Listing not found');expect(foreign.tx.listing.updateMany).not.toHaveBeenCalled();
    const images=fixture();images.tx.upload.findMany.mockResolvedValue([]);await expect(images.service.save('seller',core)).rejects.toThrow('Images must belong');expect(images.tx.listing.create).not.toHaveBeenCalled();
  });
  it('enforces basic plan limit of 10 active listings and allows editing existing ones', async () => {
    // Under limit (9 active listings) -> can create the 10th listing
    const underLimit = fixture(null, 9);
    await underLimit.service.save('seller', core);
    expect(underLimit.tx.listing.create).toHaveBeenCalled();

    // Reached limit (10 active listings) -> rejects new listing creation
    const atLimit = fixture(null, 10);
    await expect(atLimit.service.save('seller', core)).rejects.toThrow('giới hạn 10 tin đăng');
    expect(atLimit.tx.listing.create).not.toHaveBeenCalled();

    // Editing existing listing does not get blocked even if user has 10 active listings
    const editing = fixture({ ...core, id: 'listing', sellerId: 'seller', status: 'ACTIVE' }, 10);
    await editing.service.save('seller', { name: 'Cập nhật tên sản phẩm' }, 'listing');
    expect(editing.tx.listing.updateMany).toHaveBeenCalledWith({
      where: expect.objectContaining({ id: 'listing', sellerId: 'seller' }),
      data: expect.objectContaining({ name: 'Cập nhật tên sản phẩm' }),
    });
  });
  it('returns accurate quota info for basic plan', async () => {
    const { service } = fixture(null, 9);
    const quota = await service.quota('seller');
    expect(quota).toEqual(expect.objectContaining({
      plan: 'BASIC',
      limit: 10,
      used: 9,
      remaining: 1,
      canCreate: true,
    }));

    const full = fixture(null, 10);
    const fullQuota = await full.service.quota('seller');
    expect(fullQuota).toEqual(expect.objectContaining({
      plan: 'BASIC',
      limit: 10,
      used: 10,
      remaining: 0,
      canCreate: false,
    }));
  });
  it('enforces plus plan limit of 20 active listings', async () => {
    // Plus plan user with 19 active listings can create the 20th
    const underLimit = fixture(null, 19, 'PLUS');
    await underLimit.service.save('seller', core);
    expect(underLimit.tx.listing.create).toHaveBeenCalled();

    // Plus plan user with 20 active listings gets blocked
    const atLimit = fixture(null, 20, 'PLUS');
    await expect(atLimit.service.save('seller', core)).rejects.toThrow('giới hạn 20 tin đăng của gói Plus');
    expect(atLimit.tx.listing.create).not.toHaveBeenCalled();

    // Plus plan quota info returns 20 limit
    const plusQuota = await underLimit.service.quota('seller');
    expect(plusQuota).toEqual(expect.objectContaining({
      plan: 'PLUS',
      limit: 20,
      used: 19,
      remaining: 1,
      canCreate: true,
    }));
  });
});
