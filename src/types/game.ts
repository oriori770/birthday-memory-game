export type PlayerStatus =
  | "task_pending"
  | "cards_ready"
  | "needs_host"
  | "completed"
  | "bonus_tasks_only"
  | "free_match";

export type TaskStatus = "done" | "skipped" | "needs_host";

export type TaskProofType =
  | "camera_ai"
  | "voice_stt"
  | "scratch_card"
  | "svg_coloring"
  | "photo_timeline"
  | "mcq"
  | "blessing_note"
  | "sticker_placement"
  | "story_code"
  | "tap_burst"
  | "host_override";

export interface TaskResult {
  status: TaskStatus;
  proofType: TaskProofType;
  timestamp: string;
  summary?: string;
}

export interface BoardCard {
  id: string;
  pairId: string;
  label: string;
  image: string;
  matched: boolean;
}

export interface PlayerRecord {
  id: string;
  name: string;
  room_code: string | null;
  round_number: number;
  current_stage: number;
  override_stage: number | null;
  matched_pairs: number;
  status: PlayerStatus;
  board_json: BoardCard[];
  completed_stages: number[];
  last_proof_summary: string | null;
  last_event_note: string | null;
  last_seen_at: string;
}

export interface GameConfigRecord {
  id: string;
  max_unlocked_stage: number;
  updated_at: string;
}

export type TaskKind =
  | "camera"
  | "voice"
  | "scratch"
  | "coloring"
  | "timeline"
  | "mcq"
  | "blessing"
  | "stickers"
  | "code"
  | "tap_burst";

export interface StageDefinition {
  stage: number;
  kind: TaskKind;
  title: string;
  shortTitle: string;
  instruction: string;
  badgeText: string;
}

export interface SyncQueueItem {
  id: string;
  createdAt: string;
  payload: PlayerRecord;
}

export interface TaskComponentProps {
  stage: StageDefinition;
  playerName: string;
  onComplete: (result: TaskResult) => void;
}
