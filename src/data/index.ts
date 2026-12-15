import { DexieRepository } from './dexieRepository';
import type { Repository } from './repository';

export const repo: Repository = new DexieRepository();
export type { Repository };
export * from './types';
