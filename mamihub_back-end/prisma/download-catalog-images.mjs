import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const dataUrl = new URL('./catalog-data.json', import.meta.url);
const data = JSON.parse(await readFile(dataUrl, 'utf8'));
const manifest = [];
for (const product of data.products) {
  const response = await fetch(product.sourceUrl, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Source unavailable: ${product.id}`);
  const html = await response.text();
  const matches = html.match(/https:\/\/www\.ikea\.com\/[^\s"<>\\]+\/images\/products\/[^\s"<>?\\]+\.jpg/g) ?? [];
  const urls = [...new Set(matches.filter(url => url.includes(`/${product.imageStem}__`)))].slice(0, 5);
  if (urls.length < 3) throw new Error(`Not enough distinct photos: ${product.id} (${urls.length})`);
  const folder = new URL(`../../mevabe_front-end/public/assets/catalog/${product.id}/`, import.meta.url);
  await mkdir(folder, { recursive: true });
  product.images = [];
  for (const [index, url] of urls.entries()) {
    const downloadUrl = `${url}?f=xl`;
    const image = await fetch(downloadUrl, { signal: AbortSignal.timeout(30000) });
    if (!image.ok || !image.headers.get('content-type')?.startsWith('image/')) throw new Error(`Invalid image: ${product.id}`);
    const bytes = Buffer.from(await image.arrayBuffer());
    if (bytes.length < 5000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error(`Invalid JPEG: ${product.id}`);
    const filename = `${index + 1}.jpg`;
    await writeFile(new URL(filename, folder), bytes);
    const localPath = `/assets/catalog/${product.id}/${filename}`;
    product.images.push(localPath);
    manifest.push({ productId: product.id, sourcePage: product.sourceUrl, imageUrl: downloadUrl, localPath, bytes: bytes.length, retrievedAt: new Date().toISOString() });
  }
  console.log(`${product.id}: ${product.images.length} photos saved`);
}
await writeFile(dataUrl, `${JSON.stringify(data, null, 2)}\n`);
await writeFile(new URL('./catalog-image-sources.json', import.meta.url), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Saved ${manifest.length} product photos to ${fileURLToPath(new URL('../../mevabe_front-end/public/assets/catalog/', import.meta.url))}`);
