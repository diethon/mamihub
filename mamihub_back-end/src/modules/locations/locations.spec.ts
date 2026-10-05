import { ConfigService } from '@nestjs/config';
import { VietnamLocationsService } from './vietnam-locations.service.js';
import { PhotonPlacesService } from './photon-places.service.js';

describe('Vietnam administrative and free address providers', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  it('maps current v2 province/ward codes, deduplicates requests and rejects invalid codes', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json([{ code: 1, name: 'Hà Nội' }])).mockResolvedValueOnce(Response.json({ wards: [{ code: 4, name: 'Ba Đình', province_code: 1 }] }));
    vi.stubGlobal('fetch', fetcher);
    const service = new VietnamLocationsService(new ConfigService());
    expect(await Promise.all([service.provinces(), service.provinces()])).toEqual([[{ code: '01', name: 'Hà Nội' }], [{ code: '01', name: 'Hà Nội' }]]);
    expect(await service.validate('01', '00004')).toMatchObject({ wardCode: '00004', provinceName: 'Hà Nội' });
    await expect(service.validate('99', '00004')).rejects.toThrow();
    await expect(service.validate('01', '99999')).rejects.toThrow();
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(String(fetcher.mock.calls[1]?.[0])).toContain('/api/v2/p/01?depth=2');
  });
  it('serves cached administrative data after TTL when provider times out, otherwise controlled failure', async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json([{ code: 1, name: 'Hà Nội' }])).mockRejectedValue(new DOMException('timeout', 'TimeoutError'));
    vi.stubGlobal('fetch', fetcher);
    const service = new VietnamLocationsService(new ConfigService());
    await service.provinces(); vi.advanceTimersByTime(86400001);
    expect(await service.provinces()).toHaveLength(1);
    await expect(new VietnamLocationsService(new ConfigService()).provinces()).rejects.toThrow('Không thể tải');
  });
  it('restricts Photon to VN, caches results, scopes selection to the input session', async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json({ features: [{ properties: { osm_type: 'W', osm_id: 1, countrycode: 'VN', name: 'Nguyễn Huệ', city: 'Hồ Chí Minh' }, geometry: { coordinates: [106.7, 10.7] } }, { properties: { osm_type: 'W', osm_id: 2, countrycode: 'US', name: 'Foreign' }, geometry: { coordinates: [1, 1] } }] }));
    vi.stubGlobal('fetch', fetcher);
    const service = new PhotonPlacesService(new ConfigService());
    expect(await service.autocomplete('Nguyen Hue', 'a')).toHaveLength(1);
    await service.autocomplete('Nguyen Hue', 'b');
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(String(fetcher.mock.calls[0]?.[0])).toContain('countrycode=VN');
    expect(service.detail('W:1', 'a')).toMatchObject({ latitude: 10.7, longitude: 106.7 });
    expect(() => service.detail('W:1', 'foreign-session')).toThrow();
  });
  it('returns controlled autocomplete error on timeout so manual entry can continue', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('timeout', 'TimeoutError')));
    await expect(new PhotonPlacesService(new ConfigService()).autocomplete('Street', 'a')).rejects.toThrow('thủ công');
  });
});
