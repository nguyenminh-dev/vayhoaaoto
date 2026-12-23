import { describe, expect, it } from 'vitest';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { fixtureStore } from '../../scripts/fixture-store';
import { readApprovedSnapshot, sha256 } from '../../scripts/sync-content';
import { optimizeImage, parseImageSource, optimizeSnapshotImages } from '../../scripts/optimize-images';

describe('approved build pipeline', () => {
  it('loads only the matching approved snapshot and transforms images', async () => {
    const store = await fixtureStore();
    const snapshot = await readApprovedSnapshot(store);
    const directory = await mkdtemp(path.join(tmpdir(),'vayhoaaoto-image-'));
    try {
      const assets = await optimizeSnapshotImages(snapshot,store,directory,[]);
      const src = snapshot.products[0].images[0];
      expect(assets[src].srcset).toContain('320w');
      expect(assets[src].width).toBe(800);
      expect(assets[src].height).toBe(1000);
      expect((await stat(path.join(directory,path.basename(src)))).size).toBeGreaterThan(0);
    } finally { await rm(directory,{recursive:true,force:true}); }
  });
  it('rejects tampered content', async () => {
    const store = await fixtureStore();
    await expect(readApprovedSnapshot({...store,snapshot:async()=>Buffer.from('{}')})).rejects.toThrow('digest');
  });
  it('rejects a version mismatch even with a matching digest', async () => {
    const store = await fixtureStore();
    const bytes = await store.snapshot('fixture-snapshot-file');
    const pointer = Buffer.from(JSON.stringify({schemaVersion:1,snapshotFileId:'fixture-snapshot-file',contentVersion:'wrong',digest:sha256(bytes)}));
    await expect(readApprovedSnapshot({...store,approved:async()=>pointer})).rejects.toThrow('version');
  });
  it('rejects unsafe image URLs', () => {
    for(const source of ['../photo.png','file:///etc/passwd','http://cdn.example.com/a.jpg','https://127.0.0.1/a.jpg','https://cdn.example.com.evil/a.jpg','https://a:b@cdn.example.com/a.jpg']) {
      expect(()=>parseImageSource(source,['cdn.example.com'])).toThrow();
    }
    expect(parseImageSource('https://drive.google.com/file/d/1234567890abc/view?usp=sharing',[])).toEqual({driveId:'1234567890abc'});
  });
  it('checks image bytes and dimensions', async () => {
    const directory = await mkdtemp(path.join(tmpdir(),'vayhoaaoto-image-'));
    try {
      await expect(optimizeImage(Buffer.from('<svg></svg>'),directory)).rejects.toThrow();
      const tiny = await sharp({create:{width:1,height:1,channels:3,background:'#fff'}}).png().toBuffer();
      await expect(optimizeImage(tiny,directory)).rejects.toThrow('dimensions');
    } finally { await rm(directory,{recursive:true,force:true}); }
  });
});
