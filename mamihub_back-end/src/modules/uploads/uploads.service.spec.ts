import { imageMime } from './uploads.service.js';
describe('image upload signatures', () => {
  it('recognizes supported signatures and rejects arbitrary content', () => {
    expect(imageMime(Buffer.from([255, 216, 255, 224]))).toBe('image/jpeg');
    expect(imageMime(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe('image/png');
    expect(imageMime(Buffer.from('RIFFxxxxWEBP'))).toBe('image/webp');
    expect(imageMime(Buffer.from('<svg onload="bad()"/>'))).toBeUndefined();
    expect(imageMime(Buffer.alloc(0))).toBeUndefined();
  });
});
