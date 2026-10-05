import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface Province { code: string; name: string }
export interface Ward extends Province { provinceCode: string }
interface ProviderProvince { code: number; name: string; wards?: ProviderWard[] }
interface ProviderWard { code: number; name: string; province_code: number }
interface CacheEntry<T> { data?: T; expiresAt: number; pending?: Promise<T> }

@Injectable()
export class VietnamLocationsService {
  private readonly cache = new Map<string, CacheEntry<Province[] | Ward[]>>();
  private readonly ttl = 24 * 60 * 60 * 1000;
  constructor(private readonly config: ConfigService) {}

  private async load<T extends Province[] | Ward[]>(key: string, path: string, map: (data: unknown) => T): Promise<T> {
    const entry = this.cache.get(key) ?? { expiresAt: 0 };
    if (entry.data && entry.expiresAt > Date.now()) return entry.data as T;
    if (entry.pending) return entry.pending as Promise<T>;
    entry.pending = (async () => {
      try {
        const base = this.config.get<string>('PROVINCES_API_BASE_URL') ?? 'https://provinces.open-api.vn/api/v2';
        const response = await fetch(`${base.replace(/\/$/, '')}${path}`, { signal: AbortSignal.timeout(5000) });
        if (!response.ok) throw new Error('Provider unavailable');
        const data = map(await response.json());
        entry.data = data;
        entry.expiresAt = Date.now() + this.ttl;
        return data;
      } catch {
        if (entry.data) return entry.data;
        throw new ServiceUnavailableException('Không thể tải tỉnh/phường xã. Vui lòng thử lại.');
      } finally { entry.pending = undefined; }
    })();
    this.cache.set(key, entry);
    return entry.pending as Promise<T>;
  }

  provinces(): Promise<Province[]> {
    return this.load('provinces', '/', raw => {
      if (!Array.isArray(raw) || !raw.length || !raw.every(row => row && typeof row === 'object' && Number.isInteger(row.code) && typeof row.name === 'string')) throw new Error('Invalid provinces');
      return (raw as ProviderProvince[]).map(row => ({ code: String(row.code).padStart(2, '0'), name: row.name }));
    });
  }

  async wards(code: string): Promise<Ward[]> {
    const province = (await this.provinces()).find(row => row.code === code);
    if (!province) throw new BadRequestException('Tỉnh/thành phố không hợp lệ.');
    return this.load(`wards:${code}`, `/p/${code}?depth=2`, raw => {
      if (!raw || typeof raw !== 'object' || !('wards' in raw) || !Array.isArray(raw.wards) || !raw.wards.every(row => row && typeof row === 'object' && Number.isInteger(row.code) && typeof row.name === 'string' && row.province_code === Number(code))) throw new Error('Invalid wards');
      return (raw.wards as ProviderWard[]).map(row => ({ code: String(row.code).padStart(5, '0'), name: row.name, provinceCode: code }));
    });
  }

  async validate(provinceCode: string, wardCode: string) {
    const province = (await this.provinces()).find(row => row.code === provinceCode);
    if (!province) throw new BadRequestException('Tỉnh/thành phố không hợp lệ.');
    const ward = (await this.wards(provinceCode)).find(row => row.code === wardCode);
    if (!ward) throw new BadRequestException('Phường/xã không thuộc tỉnh/thành phố đã chọn.');
    return { provinceCode: province.code, provinceName: province.name, wardCode: ward.code, wardName: ward.name };
  }
}
