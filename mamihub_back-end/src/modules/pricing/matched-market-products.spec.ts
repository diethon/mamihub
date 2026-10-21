import { buildMarketSearchQuery } from './external-market.validation.js';
import { normalizeMatchedProducts } from './matched-market-products.js';

const query = buildMarketSearchQuery({ name: 'Xe ô tô điện trẻ em XGD-2023' }, 'Đồ chơi');
const match = { title: query.title, sourceUrl: 'https://shop.example/xgd?utm_source=test', price: null, condition: 'UNKNOWN' };
describe('public product identity evidence', () => {
  it('keeps no-price matches, removes tracking and discards private/provider-only fields', () => {
    expect(normalizeMatchedProducts([{ ...match, rawHtml: 'not forwarded', userId: 'private' }], query)).toEqual([
      { title: query.title, sourceUrl: 'https://shop.example/xgd', price: null, condition: 'UNKNOWN' },
    ]);
  });
  it.each(['http://shop.example/xgd', 'https://127.0.0.1/private', 'https://[::1]/private', 'https://app.internal/xgd', 'javascript:alert(1)'])('does not expose unsafe source URL %s', sourceUrl => {
    expect(normalizeMatchedProducts([{ ...match, sourceUrl }], query)).toEqual([]);
  });
  it('rejects wrong identities, invalid prices/conditions and duplicate links', () => {
    expect(normalizeMatchedProducts([{ ...match, title: 'Xe ô tô điện XGD-2024' }, { ...match, price: 0 }, { ...match, price: '1500000' },
      { ...match, condition: 'MAYBE_NEW' }, match, match], query)).toHaveLength(1);
  });
});
