import type { PlayerRecord, SyncQueueItem } from "@/types/game";
import { normalizePlayerBoard } from "@/lib/state-machine";

const PLAYER_KEY = "bday_player_state_v1";
const SYNC_QUEUE_KEY = "bday_sync_queue_v1";
const BLESSINGS_KEY = "bday_blessings_v1";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function generatePlayerId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `p-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function loadLocalPlayer(): PlayerRecord | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(PLAYER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayerRecord;
    if (!parsed?.id || !parsed?.name || !Array.isArray(parsed.board_json)) {
      return null;
    }
    const { player, changed } = normalizePlayerBoard(parsed);
    if (changed) {
      saveLocalPlayer(player);
    }
    return player;
  } catch {
    return null;
  }
}

export function saveLocalPlayer(player: PlayerRecord): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(PLAYER_KEY, JSON.stringify(player));
  } catch {
    // Ignore storage quota errors on private browsing
  }
}

export function clearLocalPlayer(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(PLAYER_KEY);
  } catch {
    // ignore
  }
}

export function saveLocalBlessing(playerName: string, text: string): void {
  if (!isBrowser()) return;
  try {
    const raw = window.localStorage.getItem(BLESSINGS_KEY);
    const list: Array<{ playerName: string; text: string; createdAt: string }> =
      raw ? JSON.parse(raw) : [];
    list.push({ playerName, text, createdAt: new Date().toISOString() });
    window.localStorage.setItem(BLESSINGS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function getSyncQueue(): SyncQueueItem[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(SYNC_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function enqueuePlayerSync(player: PlayerRecord): void {
  if (!isBrowser()) return;
  try {
    const current = getSyncQueue().filter((item) => item.id !== player.id);
    current.push({
      id: player.id,
      createdAt: new Date().toISOString(),
      payload: player,
    });
    window.localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }
}

export function removeFromSyncQueue(playerId: string): void {
  if (!isBrowser()) return;
  try {
    const remaining = getSyncQueue().filter((item) => item.id !== playerId);
    window.localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(remaining));
  } catch {
    // ignore
  }
}

export function clearSyncQueue(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(SYNC_QUEUE_KEY);
  } catch {
    // ignore
  }
}

export async function flushSyncQueue(
  upsertFn: (player: PlayerRecord) => Promise<boolean>
): Promise<number> {
  const queue = getSyncQueue();
  if (queue.length === 0) return 0;

  let flushed = 0;
  for (const item of queue) {
    const ok = await upsertFn(item.payload);
    if (ok) {
      removeFromSyncQueue(item.id);
      flushed += 1;
    }
  }
  return flushed;
}
