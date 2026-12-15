import { repo } from '../../data';
import { useRepoQuery } from '../../data/hooks';
import type { Client } from '../../data/types';

/** The person this device belongs to (shown in Today). Chosen by the support worker in Studio. */
export function useActiveClient(): Client | null | undefined {
  return useRepoQuery(async () => {
    const id = await repo.getMeta<string>('activeClientId');
    const client = id ? await repo.getClient(id) : undefined;
    return client ?? (await repo.listClients())[0] ?? null;
  }, []);
}
