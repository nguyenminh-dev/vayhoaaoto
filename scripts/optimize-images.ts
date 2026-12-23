import { lookup } from 'node:dns/promises';
import { request } from 'node:https';
import { isIP } from 'node:net';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import type { Snapshot } from '../src/utils/content';
import { MAX_IMAGE_BYTES, sha256, type SnapshotStore } from './sync-content';

export interface ImageAsset { src: string; srcset: string; width: number; height: number }
const idPattern = /^[\w-]{10,}$/;
const widths = [320, 480, 768, 960];

// Only globally routable IPv4 is permitted for custom HTTPS image hosts.
function publicIPv4(ip: string) {
  if (isIP(ip) !== 4) return false;
  const [a,b,c] = ip.split('.').map(Number);
  return a > 0 && a < 224 && a !== 10 && a !== 127 &&
    !(a === 100 && b >= 64 && b <= 127) && !(a === 169 && b === 254) &&
    !(a === 172 && b >= 16 && b <= 31) && !(a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) &&
    !(a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) && !(a === 203 && b === 0 && c === 113);
}

export function parseImageSource(source: string, hosts: string[]) {
  if (idPattern.test(source)) return { driveId: source };
  let url: URL;
  try { url = new URL(source); } catch { throw new Error('Invalid image source'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash || isIP(url.hostname)) throw new Error('Unsafe image URL');
  if (url.hostname === 'drive.google.com') {
    const driveId = /^\/file\/d\/([\w-]+)(?:\/view)?\/?$/.exec(url.pathname)?.[1] ||
      (['/open','/uc'].includes(url.pathname) ? url.searchParams.get('id') : null);
    if (!driveId || !idPattern.test(driveId)) throw new Error('Invalid Drive image link');
    return { driveId };
  }
  if (!hosts.includes(url.hostname)) throw new Error('Image host not allowlisted');
  return { url };
}

async function downloadHttps(url: URL): Promise<Uint8Array> {
  const addresses = await lookup(url.hostname, { all: true, family: 4 });
  if (!addresses.length || addresses.some(address => !publicIPv4(address.address))) throw new Error('Unsafe image host address');
  // Pin the resolved address so the request cannot resolve to a different/private IP.
  const address = addresses[0].address;
  return new Promise((resolve, reject) => {
    const req = request(url, { family: 4, lookup: (_hostname, _options, callback) => callback(null, address, 4), timeout: 15000 }, response => {
      if (response.statusCode !== 200 || !/^image\/(jpeg|png|webp|avif)(?:;|$)/i.test(response.headers['content-type'] || '')) {
        response.destroy(); reject(new Error('Invalid image response (redirects forbidden)')); return;
      }
      const chunks: Buffer[] = [];
      let length = 0;
      response.on('data', (chunk: Buffer) => {
        length += chunk.byteLength;
        if (length > MAX_IMAGE_BYTES) { response.destroy(new Error('Image exceeds size limit')); return; }
        chunks.push(chunk);
      });
      response.on('error', reject);
      response.on('end', () => resolve(Buffer.concat(chunks)));
    });
    req.on('timeout', () => req.destroy(new Error('Image download timeout')));
    req.on('error', reject);
    req.end();
  });
}

export async function optimizeImage(bytes: Uint8Array, directory: string): Promise<ImageAsset> {
  if (!bytes.byteLength || bytes.byteLength > MAX_IMAGE_BYTES) throw new Error('Image has invalid size');
  const input = sharp(bytes, { limitInputPixels: 40_000_000, failOn: 'error' });
  const metadata = await input.metadata();
  if (!['jpeg','png','webp','heif'].includes(metadata.format || '') || metadata.pages && metadata.pages > 1) throw new Error('Unsupported image format');
  const width = metadata.autoOrient.width;
  const height = metadata.autoOrient.height;
  if (width < 32 || height < 32) throw new Error('Image dimensions too small');
  const hash = sha256(bytes).slice(0,24);
  const sizes = [...new Set(widths.map(value => Math.min(width, value)))];
  const urls = [];
  await mkdir(directory, { recursive: true });
  for (const size of sizes) {
    const filename = `${hash}-${size}.webp`;
    const output = await input.clone().autoOrient().resize({ width: size, withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
    await writeFile(path.join(directory,filename), output);
    urls.push({ src: `/images/generated/${filename}`, width: size });
  }
  const largest = urls[urls.length-1];
  return { src: largest.src, srcset: urls.map(value => `${value.src} ${value.width}w`).join(', '), width: largest.width, height: Math.round(height * largest.width / width) };
}

export async function optimizeSnapshotImages(snapshot: Snapshot, store: SnapshotStore, directory: string, hosts: string[]) {
  const assets: Record<string, ImageAsset> = {};
  const processed = new Map<string, ImageAsset>();
  async function convert(source: string) {
    let asset = processed.get(source);
    if (!asset) {
      const parsed = parseImageSource(source, hosts);
      const bytes = parsed.driveId ? await store.image(parsed.driveId) : await downloadHttps(parsed.url!);
      asset = await optimizeImage(bytes, directory);
      processed.set(source, asset);
      assets[asset.src] = asset;
    }
    return asset.src;
  }
  for (const item of [...snapshot.products, ...snapshot.looks]) {
    for (const index of item.images.keys()) item.images[index] = await convert(item.images[index]);
  }
  if (typeof snapshot.settings.avatar_image === 'string' && snapshot.settings.avatar_image) {
    snapshot.settings.avatar_image = await convert(snapshot.settings.avatar_image);
  }
  return assets;
}
