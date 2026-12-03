/// <reference types="node" />
import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { Blob as NodeBlob, File as NodeFile } from 'node:buffer';

if (typeof window !== 'undefined') {
  // Les Blob de jsdom ne passent pas le clonage de fake-indexeddb (ils deviennent `{}`) : on prend
  // ceux de Node, comme le ferait un vrai navigateur avec IndexedDB (photos des mouvements, US14).
  globalThis.Blob = NodeBlob as unknown as typeof Blob;
  globalThis.File = NodeFile as unknown as typeof File;
  // Adresses temporaires de fichiers : jsdom n'affiche pas d'image, une adresse factice suffit.
  URL.createObjectURL = () => 'blob:test';
  URL.revokeObjectURL = () => {};
}
