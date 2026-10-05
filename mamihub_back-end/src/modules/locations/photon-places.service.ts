import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface Feature {
  properties: { osm_type?: string; osm_id?: number; countrycode?: string; name?: string; street?: string; housenumber?: string; district?: string; city?: string; state?: string; country?: string };
  geometry: { coordinates: number[] };
}
interface Place { placeId: string; description: string; mainText: string; secondaryText: string; latitude: number; longitude: number }

/** Public Photon is suitable for modest MVP traffic; keep requests bounded and cached. */
@Injectable()
export class PhotonPlacesService {
  private readonly cache = new Map<string, { until: number; places: Place[] }>();
  private readonly selections = new Map<string, { until: number; place: Place }>();
  private readonly pending = new Map<string, Promise<Place[]>>();
  constructor(private readonly config: ConfigService) {}

  private prune<T extends { until: number }>(map: Map<string, T>) {
    for (const [key, value] of map) if (value.until < Date.now()) map.delete(key);
    while (map.size > 500) { const key = map.keys().next().value; if (key) map.delete(key); }
  }

  private async search(input: string): Promise<Place[]> {
    const url = new URL(`${this.config.get<string>('PHOTON_API_BASE_URL', 'https://photon.komoot.io').replace(/\/$/, '')}/api/`);
    url.search = new URLSearchParams({ q: input, limit: '5', countrycode: 'VN' }).toString();
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(5000), headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('Provider unavailable');
      const result = await response.json() as { features?: Feature[] };
      if (!Array.isArray(result.features)) throw new Error('Invalid provider response');
      return result.features.flatMap(feature => {
        const p = feature.properties;
        const [longitude, latitude] = feature.geometry?.coordinates ?? [];
        if (p?.countrycode?.toUpperCase() !== 'VN' || !p.osm_type || !Number.isSafeInteger(p.osm_id) || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];
        const street = [p.housenumber, p.street].filter(Boolean).join(' ');
        const mainText = street || p.name || '';
        if (!mainText) return [];
        const secondaryText = [...new Set([p.name !== mainText ? p.name : '', p.district, p.city, p.state, p.country].filter(Boolean))].join(', ');
        return [{ placeId: `${p.osm_type}:${p.osm_id}`, description: [mainText, secondaryText].filter(Boolean).join(', '), mainText, secondaryText, latitude, longitude }];
      });
    } catch { throw new ServiceUnavailableException('Gợi ý địa chỉ tạm thời không khả dụng. Bạn vẫn có thể nhập địa chỉ thủ công.'); }
  }

  async autocomplete(input: string, sessionToken: string) {
    this.prune(this.cache); this.prune(this.selections);
    const key = input.trim().toLocaleLowerCase('vi');
    let places = this.cache.get(key)?.places;
    if (!places) {
      let request = this.pending.get(key);
      if (!request) {
        request = this.search(input.trim()).then(result => { this.cache.set(key, { until: Date.now() + 600000, places: result }); return result; }).finally(() => this.pending.delete(key));
        this.pending.set(key, request);
      }
      places = await request;
    }
    for (const place of places) this.selections.set(`${sessionToken}:${place.placeId}`, { until: Date.now() + 600000, place });
    this.prune(this.cache); this.prune(this.selections);
    return places.map(({ placeId, description, mainText, secondaryText }) => ({ placeId, description, mainText, secondaryText }));
  }

  detail(placeId: string, sessionToken: string) {
    this.prune(this.selections);
    const selected = this.selections.get(`${sessionToken}:${placeId}`);
    if (!selected) throw new BadRequestException('Gợi ý đã hết hạn. Hãy tìm lại hoặc nhập địa chỉ thủ công.');
    const p = selected.place;
    return { placeId: p.placeId, formattedAddress: p.description, latitude: p.latitude, longitude: p.longitude };
  }
}
