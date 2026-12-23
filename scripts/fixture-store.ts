import sharp from 'sharp';
import { catalogFixture } from '../tests/fixtures/catalog';
import { sha256, contentDigest, type SnapshotStore } from './sync-content';

// CI-only approved-snapshot adapter. Real checkout links are intentionally absent.
export async function fixtureStore(): Promise<SnapshotStore> {
  const snapshot = structuredClone(catalogFixture);
  snapshot.demo = false;
  snapshot.contentVersion = 'fixture-v1';
  for (const product of snapshot.products) {
    product.affiliateLinks = [{ platform: 'shopee', url: 'https://shopee.vn/fixture-test-only' }];
    product.images = [`fixture-image-${product.code}`];
  }
  for (const look of snapshot.looks) look.images = [`fixture-image-${look.code}`];
  snapshot.settings.avatar_image = 'fixture-image-avatar';
  snapshot.contentVersion = contentDigest(snapshot);
  const bytes = Buffer.from(JSON.stringify(snapshot));
  const id = 'fixture-snapshot-file';
  const pointer = Buffer.from(JSON.stringify({schemaVersion:1,snapshotFileId:id,contentVersion:snapshot.contentVersion,digest:sha256(bytes)}));
  const image = await sharp({ create: { width: 800, height: 1000, channels: 3, background: '#f0eae3' } }).png().toBuffer();
  return {
    approved: async () => pointer,
    snapshot: async fileId => { if (fileId !== id) throw new Error('Unknown fixture snapshot'); return bytes; },
    image: async fileId => { if (!fileId.startsWith('fixture-image-')) throw new Error('Unknown fixture image'); return image; },
  };
}
