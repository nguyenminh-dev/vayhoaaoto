import { spawnSync } from 'node:child_process';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { googleStore, readApprovedSnapshot, type SnapshotStore } from './sync-content';
import { optimizeSnapshotImages } from './optimize-images';
import { fixtureStore } from './fixture-store';
import { bundledStore } from './bundled-store';
import { loadLocalSheet } from './sync-local-sheet';
import type { Snapshot } from '../src/utils/content';

const fixture = process.argv.includes('--fixture');
const local = process.argv.includes('--sheet');
const syncOnly = process.argv.includes('--sync-only');
const mode = local ? 'local-sheet' : fixture ? 'fixture' : 'production';
const target = 'src/data/generated';
const imageDirectory = 'public/images/generated';
await rm(target, { recursive: true, force: true });
await rm(imageDirectory, { recursive: true, force: true });
try {
  let store:SnapshotStore;
  let snapshot:Snapshot;
  let localSource:{spreadsheetId:string;readAt:string}|undefined;
  if(local){
    const source=await loadLocalSheet(process.env);
    snapshot=source.snapshot;
    localSource={spreadsheetId:source.spreadsheetId,readAt:source.readAt};
    const unavailable=async()=>{throw new Error('Drive image access requires a read-only Google service account and image folder')};
    store=process.env.GOOGLE_SERVICE_ACCOUNT_JSON&&process.env.GOOGLE_IMAGE_FOLDER_ID
      ? await googleStore({...process.env,GOOGLE_SNAPSHOT_FOLDER_ID:process.env.GOOGLE_SNAPSHOT_FOLDER_ID||process.env.GOOGLE_IMAGE_FOLDER_ID})
      : {approved:unavailable,snapshot:unavailable,image:unavailable};
  } else {
    if(syncOnly) throw new Error('Sync-only is supported for the local Google Sheet preview');
    store=fixture ? await fixtureStore() : process.env.GOOGLE_SERVICE_ACCOUNT_JSON ? await googleStore(process.env) : bundledStore();
    if (!fixture && !process.env.GOOGLE_SERVICE_ACCOUNT_JSON) console.log('Using approved Google Sheets export from content/snapshot.json');
    snapshot=await readApprovedSnapshot(store);
  }
  const hosts=(process.env.IMAGE_HOST_ALLOWLIST||'').split(',').map(value=>value.trim().toLowerCase()).filter(Boolean);
  const assets=await optimizeSnapshotImages(snapshot,store,imageDirectory,hosts);
  await mkdir(target,{recursive:true});
  await writeFile(`${target}/snapshot.json`,JSON.stringify(snapshot));
  await writeFile(`${target}/image-assets.json`,JSON.stringify(assets));
  await writeFile(`${target}/build-mode.json`,JSON.stringify({mode,version:snapshot.contentVersion,...localSource}));
  if(!syncOnly){
    const result = spawnSync(process.execPath, ['node_modules/.bin/astro','build','--mode',mode], {
      stdio:'inherit', env:{...process.env, APPROVED_BUILD_VERSION:snapshot.contentVersion, APPROVED_BUILD_MODE:mode},
    });
    if (result.error || result.status !== 0) throw new Error('Astro build failed');
  }
  if(localSource) console.log(`Google Sheet source ${localSource.spreadsheetId}, read at ${localSource.readAt}`);
} catch (error) {
  await rm(target,{recursive:true,force:true});
  await rm(imageDirectory,{recursive:true,force:true});
  console.error(`Build failed: ${error instanceof Error && !('response' in error) ? error.message.split('\n')[0] : 'Google API request failed'}`);
  process.exitCode=1;
}
