import { createHash } from 'node:crypto';
import { GoogleAuth } from 'google-auth-library';
import { z } from 'zod';
import { snapshotSchema, type Snapshot } from '../src/utils/content';

const fileId = /^[\w-]{10,}$/;
const pointerSchema = z.object({
  schemaVersion: z.literal(1),
  snapshotFileId: z.string().regex(fileId),
  contentVersion: z.string().min(1),
  digest: z.string().regex(/^[a-f0-9]{64}$/),
});
export const MAX_SNAPSHOT_BYTES = 8 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

export interface SnapshotStore {
  approved(): Promise<Uint8Array>;
  snapshot(id: string): Promise<Uint8Array>;
  image(id: string): Promise<Uint8Array>;
}
export const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
function canonical(value: unknown): string {
  if (Array.isArray(value)) return '['+value.map(canonical).join(',')+']';
  if (value && typeof value === 'object') {
    const fields = value as Record<string,unknown>;
    return '{'+Object.keys(fields).sort().map(key=>JSON.stringify(key)+':'+canonical(fields[key])).join(',')+'}';
  }
  return JSON.stringify(value);
}
export function contentDigest(snapshot: Snapshot) {
  const content=Object.fromEntries(Object.entries(snapshot).filter(([key])=>key!=='contentVersion'&&key!=='publishedAt'));
  return sha256(Buffer.from(canonical(content),'utf8'));
}

export async function readApprovedSnapshot(store: SnapshotStore) {
  const pointer = pointerSchema.parse(JSON.parse(Buffer.from(await store.approved()).toString('utf8')));
  const bytes = await store.snapshot(pointer.snapshotFileId);
  if (bytes.byteLength > MAX_SNAPSHOT_BYTES || sha256(bytes) !== pointer.digest) {
    throw new Error('Snapshot digest or size mismatch');
  }
  const snapshot = snapshotSchema.parse(JSON.parse(Buffer.from(bytes).toString('utf8')));
  if (snapshot.demo || snapshot.contentVersion !== pointer.contentVersion || contentDigest(snapshot) !== snapshot.contentVersion) {
    throw new Error('Approved snapshot version or demo flag invalid');
  }
  return snapshot;
}

const fileMetadata = z.object({ id: z.string(), mimeType: z.string(), parents: z.array(z.string()), size: z.string(), trashed: z.boolean() });

export async function googleStore(env: NodeJS.ProcessEnv): Promise<SnapshotStore> {
  const snapshotFolder = env.GOOGLE_SNAPSHOT_FOLDER_ID;
  const imageFolder = env.GOOGLE_IMAGE_FOLDER_ID;
  if (!env.GOOGLE_SERVICE_ACCOUNT_JSON || !snapshotFolder || !imageFolder) {
    throw new Error('Missing Google service account, snapshot folder or image folder');
  }
  if (!fileId.test(snapshotFolder) || !fileId.test(imageFolder)) throw new Error('Invalid Google Drive folder ID');
  let credentials;
  try { credentials = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON); }
  catch { throw new Error('Invalid Google service account JSON'); }
  if (credentials.type !== 'service_account' || !credentials.client_email || !credentials.private_key) {
    throw new Error('Expected Google service account credentials');
  }
  const auth = new GoogleAuth({ credentials, scopes: ['https://www.googleapis.com/auth/drive.readonly'] });
  const client = await auth.getClient();
  async function download(id: string, folder: string, maxBytes: number, allowedMime: RegExp) {
    if (!fileId.test(id)) throw new Error('Invalid Google Drive file ID');
    const url = `https://www.googleapis.com/drive/v3/files/${id}`;
    const metadata = fileMetadata.parse((await client.request({ url, params: { fields: 'id,mimeType,parents,size,trashed', supportsAllDrives: true } })).data);
    const size = Number(metadata.size);
    if (metadata.trashed || !metadata.parents.includes(folder) || !allowedMime.test(metadata.mimeType) || !Number.isSafeInteger(size) || size <= 0 || size > maxBytes) {
      throw new Error('Drive file outside allowed folder or invalid type/size');
    }
    const response = await client.request<ArrayBuffer>({ url, params: { alt: 'media', supportsAllDrives: true }, responseType: 'arraybuffer', maxContentLength: maxBytes });
    const bytes = Buffer.from(response.data);
    if (bytes.byteLength > maxBytes || bytes.byteLength !== size) throw new Error('Drive file size mismatch');
    return bytes;
  }
  return {
    async approved() {
      const response = await client.request<{ files: { id: string }[]; nextPageToken?: string }>({
        url: 'https://www.googleapis.com/drive/v3/files',
        params: { q: `'${snapshotFolder}' in parents and name = 'approved.json' and trashed = false`, fields: 'files(id),nextPageToken', pageSize: 2 },
      });
      if (response.data.files.length !== 1 || response.data.nextPageToken) throw new Error('Expected exactly one approved snapshot pointer');
      return download(response.data.files[0].id, snapshotFolder, 8192, /^(application\/json|text\/plain)$/);
    },
    snapshot: id => download(id, snapshotFolder, MAX_SNAPSHOT_BYTES, /^(application\/json|text\/plain)$/),
    image: id => download(id, imageFolder, MAX_IMAGE_BYTES, /^image\/(jpeg|png|webp|avif)$/),
  };
}
