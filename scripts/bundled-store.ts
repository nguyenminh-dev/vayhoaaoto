import {readFile} from 'node:fs/promises';
import type {SnapshotStore} from './sync-content';

export function bundledStore(): SnapshotStore {
  return {
    approved: () => readFile('content/approved.json'),
    snapshot: (id) => {
      if (id !== 'bundled-snapshot') throw new Error('Unknown bundled snapshot');
      return readFile('content/snapshot.json');
    },
    image: async () => {
      throw new Error('Drive images require a Google service account');
    },
  };
}
