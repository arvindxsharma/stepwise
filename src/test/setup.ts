import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { Blob as NodeBlob } from 'node:buffer';

// jsdom's Blob lacks arrayBuffer(); use Node's spec-complete Blob so media code runs as in browsers.
globalThis.Blob = NodeBlob as unknown as typeof Blob;
