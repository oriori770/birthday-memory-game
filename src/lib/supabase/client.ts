import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { GameConfigRecord, PlayerRecord } from "@/types/game";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

const DEMO_CONFIG_KEY = "bday_demo_game_config_v1";
const DEMO_PLAYERS_KEY = "bday_demo_players_v1";
const DEMO_CHANNEL_NAME = "bday_game_realtime_demo";

let supabaseSingleton: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!supabaseSingleton) {
    supabaseSingleton = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseSingleton;
}

/* ============================================================================
 * Local Cross-Tab Fallback (when Supabase env vars are not set yet)
 * ============================================================================ */

function postDemoBroadcast(type: "config" | "players", payload?: unknown) {
  if (typeof window === "undefined") return;
  try {
    if ("BroadcastChannel" in window) {
      const ch = new BroadcastChannel(DEMO_CHANNEL_NAME);
      ch.postMessage({ type, payload });
      ch.close();
    }
  } catch {
    // ignore
  }
}

function readDemoConfig(): GameConfigRecord {
  const fallback: GameConfigRecord = {
    id: "default",
    max_unlocked_stage: 1,
    updated_at: new Date().toISOString(),
  };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(DEMO_CONFIG_KEY);
    if (!raw) return fallback;
    return JSON.parse(raw) as GameConfigRecord;
  } catch {
    return fallback;
  }
}

function writeDemoConfig(config: GameConfigRecord) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_CONFIG_KEY, JSON.stringify(config));
    postDemoBroadcast("config", config);
  } catch {
    // ignore
  }
}

function readDemoPlayers(): Record<string, PlayerRecord> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(DEMO_PLAYERS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, PlayerRecord>;
  } catch {
    return {};
  }
}

function writeDemoPlayers(players: Record<string, PlayerRecord>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_PLAYERS_KEY, JSON.stringify(players));
    postDemoBroadcast("players");
  } catch {
    // ignore
  }
}

/* ============================================================================
 * Data Operations (Supabase OR Local Cross-Tab Demo Fallback)
 * ============================================================================ */

export async function fetchGameConfig(): Promise<GameConfigRecord> {
  const client = getSupabaseClient();
  if (!client) {
    return readDemoConfig();
  }

  const { data, error } = await client
    .from("game_config")
    .select("*")
    .eq("id", "default")
    .maybeSingle();

  if (error || !data) {
    return {
      id: "default",
      max_unlocked_stage: 1,
      updated_at: new Date().toISOString(),
    };
  }
  return data as GameConfigRecord;
}

export async function updateMaxUnlockedStage(
  stage: number
): Promise<GameConfigRecord> {
  const clamped = Math.max(1, Math.min(10, Math.round(stage)));
  const updated: GameConfigRecord = {
    id: "default",
    max_unlocked_stage: clamped,
    updated_at: new Date().toISOString(),
  };

  const client = getSupabaseClient();
  if (!client) {
    writeDemoConfig(updated);
    return updated;
  }

  const { data, error } = await client
    .from("game_config")
    .upsert(updated, { onConflict: "id" })
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || "שגיאה בעדכון השלב הגלובלי");
  }
  return data as GameConfigRecord;
}

export async function upsertPlayer(player: PlayerRecord): Promise<boolean> {
  const stamped: PlayerRecord = {
    ...player,
    last_seen_at: new Date().toISOString(),
  };

  const client = getSupabaseClient();
  if (!client) {
    const map = readDemoPlayers();
    map[stamped.id] = stamped;
    writeDemoPlayers(map);
    return true;
  }

  const { error } = await client
    .from("players")
    .upsert(stamped, { onConflict: "id" });

  return !error;
}

export async function fetchPlayerById(
  playerId: string
): Promise<PlayerRecord | null> {
  const result = await fetchPlayerStatus(playerId);
  return result.status === "found" ? result.player : null;
}

export async function fetchPlayerStatus(
  playerId: string
): Promise<
  | { status: "found"; player: PlayerRecord }
  | { status: "missing" }
  | { status: "error" }
> {
  const client = getSupabaseClient();
  if (!client) {
    const map = readDemoPlayers();
    const found = map[playerId];
    return found ? { status: "found", player: found } : { status: "missing" };
  }

  const { data, error } = await client
    .from("players")
    .select("*")
    .eq("id", playerId)
    .maybeSingle();

  if (error) return { status: "error" };
  if (!data) return { status: "missing" };
  return { status: "found", player: data as PlayerRecord };
}

export async function deletePlayer(playerId: string): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) {
    const map = readDemoPlayers();
    delete map[playerId];
    writeDemoPlayers(map);
    return true;
  }

  const { error } = await client.from("players").delete().eq("id", playerId);
  return !error;
}

export async function deleteAllPlayers(): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) {
    writeDemoPlayers({});
    return true;
  }

  const { error } = await client.from("players").delete().not("id", "is", null);
  return !error;
}

export async function fetchAllPlayers(): Promise<PlayerRecord[]> {
  const client = getSupabaseClient();
  if (!client) {
    return Object.values(readDemoPlayers()).sort(
      (a, b) =>
        new Date(b.last_seen_at).getTime() - new Date(a.last_seen_at).getTime()
    );
  }

  const { data, error } = await client
    .from("players")
    .select("*")
    .order("last_seen_at", { ascending: false });

  if (error || !data) return [];
  return data as PlayerRecord[];
}

export async function patchPlayer(
  playerId: string,
  patch: Partial<PlayerRecord>
): Promise<PlayerRecord | null> {
  const client = getSupabaseClient();
  if (!client) {
    const map = readDemoPlayers();
    const existing = map[playerId];
    if (!existing) return null;
    const next: PlayerRecord = {
      ...existing,
      ...patch,
      last_seen_at: new Date().toISOString(),
    };
    map[playerId] = next;
    writeDemoPlayers(map);
    return next;
  }

  const { data, error } = await client
    .from("players")
    .update({ ...patch, last_seen_at: new Date().toISOString() })
    .eq("id", playerId)
    .select()
    .single();

  if (error || !data) return null;
  return data as PlayerRecord;
}

/* ============================================================================
 * Realtime Subscriptions
 * ============================================================================ */

export function subscribeToGameConfig(
  onUpdate: (config: GameConfigRecord) => void
): () => void {
  const client = getSupabaseClient();
  if (!client) {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === DEMO_CONFIG_KEY) onUpdate(readDemoConfig());
    };
    window.addEventListener("storage", handleStorage);

    let channel: BroadcastChannel | null = null;
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(DEMO_CHANNEL_NAME);
      channel.onmessage = (event) => {
        if (event.data?.type === "config") onUpdate(readDemoConfig());
      };
    }

    return () => {
      window.removeEventListener("storage", handleStorage);
      channel?.close();
    };
  }

  const channel = client
    .channel(`game-config-${Math.random().toString(36).slice(2)}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "game_config",
        filter: "id=eq.default",
      },
      (payload) => {
        if (payload.new) {
          onUpdate(payload.new as GameConfigRecord);
        }
      }
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}

export function subscribeToPlayer(
  playerId: string,
  onUpdate: (player: PlayerRecord) => void,
  onDelete?: () => void
): () => void {
  const client = getSupabaseClient();
  if (!client) {
    const notify = () => {
      const found = readDemoPlayers()[playerId];
      if (found) onUpdate(found);
      else onDelete?.();
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === DEMO_PLAYERS_KEY) notify();
    };
    window.addEventListener("storage", handleStorage);

    let channel: BroadcastChannel | null = null;
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(DEMO_CHANNEL_NAME);
      channel.onmessage = (event) => {
        if (event.data?.type === "players") notify();
      };
    }

    return () => {
      window.removeEventListener("storage", handleStorage);
      channel?.close();
    };
  }

  const channel = client
    .channel(`player-${playerId}-${Math.random().toString(36).slice(2)}`)
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "players",
        filter: `id=eq.${playerId}`,
      },
      (payload) => {
        if (payload.new) {
          onUpdate(payload.new as PlayerRecord);
        }
      }
    )
    .on(
      "postgres_changes",
      {
        event: "DELETE",
        schema: "public",
        table: "players",
        filter: `id=eq.${playerId}`,
      },
      () => {
        onDelete?.();
      }
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}

export function subscribeToAllPlayers(
  onRefresh: () => void
): () => void {
  const client = getSupabaseClient();
  if (!client) {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === DEMO_PLAYERS_KEY) onRefresh();
    };
    window.addEventListener("storage", handleStorage);

    let channel: BroadcastChannel | null = null;
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(DEMO_CHANNEL_NAME);
      channel.onmessage = (event) => {
        if (event.data?.type === "players") onRefresh();
      };
    }

    return () => {
      window.removeEventListener("storage", handleStorage);
      channel?.close();
    };
  }

  const channel = client
    .channel(`host-players-${Math.random().toString(36).slice(2)}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "players" },
      () => {
        onRefresh();
      }
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}
