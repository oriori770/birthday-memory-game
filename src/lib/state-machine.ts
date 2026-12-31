import { BIRTHDAY_CONFIG } from "@/config/game-config";
import type {
  BoardCard,
  PlayerRecord,
  PlayerStatus,
  TaskResult,
} from "@/types/game";

export function createShuffledBoard(): BoardCard[] {
  const cards: BoardCard[] = [];
  for (const pair of BIRTHDAY_CONFIG.cardPairs) {
    cards.push(
      {
        id: `${pair.pairId}-a`,
        pairId: pair.pairId,
        label: pair.label,
        image: pair.image,
        matched: false,
      },
      {
        id: `${pair.pairId}-b`,
        pairId: pair.pairId,
        label: pair.label,
        image: pair.image,
        matched: false,
      }
    );
  }

  // Fisher-Yates shuffle
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

const LEGACY_PAIR_MAP: Record<string, string> = {
  cake: "trike",
  toast: "farm",
  travel: "smile",
  music: "picnic",
  gift: "flowers",
};

/**
 * מסנכרן לוח שמור (מ-localStorage או Supabase) מול הגדרות הקלפים העדכניות.
 * ממפה קלפים ישנים שהוחלפו לתמונות החדשות מבלי לאבד מיקום או זוגות שכבר נמצאו.
 */
export function syncBoardWithConfig(board: BoardCard[]): {
  board: BoardCard[];
  changed: boolean;
} {
  const pairById = new Map<string, (typeof BIRTHDAY_CONFIG.cardPairs)[number]>(
    BIRTHDAY_CONFIG.cardPairs.map((pair) => [pair.pairId, pair])
  );
  const fallbackPairs = BIRTHDAY_CONFIG.cardPairs;
  const dynamicLegacyMap = new Map<string, string>();
  const usedTargets = new Set<string>();

  for (const card of board) {
    if (pairById.has(card.pairId)) {
      usedTargets.add(card.pairId);
    }
  }

  let changed = false;

  const nextBoard = board.map((card) => {
    let target = pairById.get(card.pairId);

    if (!target) {
      let mappedId = dynamicLegacyMap.get(card.pairId);
      if (!mappedId) {
        const preferred = LEGACY_PAIR_MAP[card.pairId];
        if (preferred && pairById.has(preferred) && !usedTargets.has(preferred)) {
          mappedId = preferred;
        } else {
          const nextUnused = fallbackPairs.find((p) => !usedTargets.has(p.pairId));
          mappedId = nextUnused?.pairId ?? fallbackPairs[0].pairId;
        }
        dynamicLegacyMap.set(card.pairId, mappedId);
        usedTargets.add(mappedId);
      }
      target = pairById.get(mappedId);
    }

    if (!target) return card;

    const suffixMatch = card.id.match(/-(a|b)$/);
    const nextId = suffixMatch ? `${target.pairId}-${suffixMatch[1]}` : card.id;

    if (
      card.pairId !== target.pairId ||
      card.image !== target.image ||
      card.label !== target.label ||
      card.id !== nextId
    ) {
      changed = true;
      return {
        ...card,
        id: nextId,
        pairId: target.pairId,
        label: target.label,
        image: target.image,
      };
    }

    return card;
  });

  return { board: changed ? nextBoard : board, changed };
}

export function normalizePlayerBoard(player: PlayerRecord): {
  player: PlayerRecord;
  changed: boolean;
} {
  const { board, changed } = syncBoardWithConfig(player.board_json);
  if (!changed) return { player, changed: false };
  return {
    player: {
      ...player,
      board_json: board,
    },
    changed: true,
  };
}

export function createInitialPlayer(
  id: string,
  name: string,
  roomCode: string | null = null
): PlayerRecord {
  return {
    id,
    name: name.trim(),
    room_code: roomCode?.trim() || null,
    round_number: 1,
    current_stage: 1,
    override_stage: null,
    matched_pairs: 0,
    status: "task_pending",
    board_json: createShuffledBoard(),
    completed_stages: [],
    last_proof_summary: null,
    last_event_note: "הצטרף/ה למשחק",
    last_seen_at: new Date().toISOString(),
  };
}

/**
 * בודק האם השלב הנוכחי של השחקן פתוח לביצוע.
 * העלאת max_unlocked_stage פותחת שלבים חדשים מבלי לקפוץ בכוח על שחקנים באמצע שלב קודם.
 */
export function isStageUnlockedForPlayer(
  player: PlayerRecord,
  maxUnlockedStage: number
): boolean {
  const effectiveCeiling = Math.max(
    1,
    maxUnlockedStage,
    player.override_stage ?? 0
  );
  return player.current_stage <= effectiveCeiling;
}

/**
 * ספירת זוגות תואמים מתוך לוח הקלפים
 */
export function countMatchedPairs(board: BoardCard[]): number {
  const matchedCards = board.filter((c) => c.matched).length;
  return Math.floor(matchedCards / 2);
}

/**
 * מעבר מצב לאחר השלמת משימה (אוטומטי או נפילה למנחה)
 */
export function applyTaskResult(
  player: PlayerRecord,
  result: TaskResult
): PlayerRecord {
  const now = result.timestamp || new Date().toISOString();

  if (result.status === "needs_host") {
    return {
      ...player,
      status: "needs_host",
      last_proof_summary: result.summary ?? "ממתין לאישור מנחה",
      last_event_note: `שלב ${player.current_stage}: דרוש אישור מנחה`,
      last_seen_at: now,
    };
  }

  const completedStages = Array.from(
    new Set([...player.completed_stages, player.current_stage])
  ).sort((a, b) => a - b);

  // מצב בונוס (כל 5 הזוגות כבר נמצאו): ממשיכים למשימה הבאה בלי הפיכת קלפים
  if (
    player.status === "bonus_tasks_only" ||
    player.matched_pairs >= BIRTHDAY_CONFIG.totalPairs
  ) {
    if (player.current_stage >= BIRTHDAY_CONFIG.totalStages) {
      return {
        ...player,
        status: "completed",
        completed_stages: completedStages,
        last_proof_summary: result.summary ?? "הושלמו כל המשימות!",
        last_event_note: "סיים/ה את כל 10 השלבים והלוח!",
        last_seen_at: now,
      };
    }

    return {
      ...player,
      current_stage: player.current_stage + 1,
      status: "bonus_tasks_only",
      completed_stages: completedStages,
      last_proof_summary: result.summary ?? "משימת בונוס הושלמה",
      last_event_note: `השלים/ה משימת בונוס #${player.current_stage}`,
      last_seen_at: now,
    };
  }

  // מעבר רגיל: פתיחת בחירת 2 קלפים בלוח האישי
  return {
    ...player,
    status: "cards_ready",
    completed_stages: completedStages,
    last_proof_summary: result.summary ?? "המשימה אומתה",
    last_event_note: `שלב ${player.current_stage} אומת — בחירת 2 קלפים`,
    last_seen_at: now,
  };
}

/**
 * מעבר מצב לאחר בחירת 2 קלפים בלוח הזיכרון
 */
export function applyTwoCardPickResult(
  player: PlayerRecord,
  cardAId: string,
  cardBId: string
): { nextPlayer: PlayerRecord; isMatch: boolean } {
  const cardA = player.board_json.find((c) => c.id === cardAId);
  const cardB = player.board_json.find((c) => c.id === cardBId);
  const isMatch = Boolean(cardA && cardB && cardA.pairId === cardB.pairId);

  const nextBoard = isMatch
    ? player.board_json.map((card) =>
        card.id === cardAId || card.id === cardBId
          ? { ...card, matched: true }
          : card
      )
    : player.board_json;

  const matchedPairs = countMatchedPairs(nextBoard);
  const now = new Date().toISOString();

  // במצב FREE_MATCH (אחרי 10 שלבים): בחירות חופשיות עד שכל 5 הזוגות נמצאו
  if (player.status === "free_match") {
    const allMatched = matchedPairs >= BIRTHDAY_CONFIG.totalPairs;
    return {
      isMatch,
      nextPlayer: {
        ...player,
        board_json: nextBoard,
        matched_pairs: matchedPairs,
        status: allMatched ? "completed" : "free_match",
        last_event_note: allMatched
          ? "סיים/ה את הלוח במצב התאמה חופשית!"
          : isMatch
            ? `נמצא זוג (${matchedPairs}/5) בהתאמה חופשית`
            : "לא התאים — נסו שוב בחופשיות",
        last_seen_at: now,
      },
    };
  }

  // בדיקת חוקי סיום שלב (PLAN.md 2.1 + 5.2):
  let nextStatus: PlayerStatus = "task_pending";
  let nextStage = player.current_stage + 1;
  let eventNote = isMatch
    ? `מצא/ה זוג (${matchedPairs}/5)! עבר/ה לשלב ${Math.min(nextStage, 10)}`
    : `לא זוג — ממשיכים לשלב ${Math.min(nextStage, 10)}`;

  if (matchedPairs >= BIRTHDAY_CONFIG.totalPairs) {
    if (player.current_stage >= BIRTHDAY_CONFIG.totalStages) {
      nextStatus = "completed";
      nextStage = BIRTHDAY_CONFIG.totalStages;
      eventNote = "כל 5 הזוגות ו-10 השלבים הושלמו!";
    } else if (player.current_stage >= 5) {
      // אחרי 5 שלבים, אם כל 5 הזוגות כבר נמצאו -> BONUS_TASKS_ONLY
      nextStatus = "bonus_tasks_only";
      eventNote = "כל 5 הזוגות נמצאו! מעבר למשימות בונוס";
    } else {
      nextStatus = "bonus_tasks_only";
      eventNote = "כל 5 הזוגות נמצאו! מעבר למשימות בונוס";
    }
  } else if (player.current_stage >= BIRTHDAY_CONFIG.totalStages) {
    // אחרי 10 שלבים, אם נותרו קלפים -> FREE_MATCH
    nextStatus = "free_match";
    nextStage = BIRTHDAY_CONFIG.totalStages;
    eventNote = "הושלמו 10 שלבים — מעבר להתאמה חופשית!";
  }

  return {
    isMatch,
    nextPlayer: {
      ...player,
      board_json: nextBoard,
      matched_pairs: matchedPairs,
      current_stage: nextStage,
      status: nextStatus,
      last_event_note: eventNote,
      last_seen_at: now,
    },
  };
}

/**
 * אישור או עקיפת שלב ממוקדת על ידי המנחה
 */
export function applyHostApproval(player: PlayerRecord): PlayerRecord {
  const now = new Date().toISOString();
  const completedStages = Array.from(
    new Set([...player.completed_stages, player.current_stage])
  ).sort((a, b) => a - b);

  const nextOverride = Math.max(player.override_stage ?? 0, player.current_stage);

  if (
    player.status === "bonus_tasks_only" ||
    player.matched_pairs >= BIRTHDAY_CONFIG.totalPairs
  ) {
    if (player.current_stage >= BIRTHDAY_CONFIG.totalStages) {
      return {
        ...player,
        override_stage: nextOverride,
        completed_stages: completedStages,
        status: "completed",
        last_proof_summary: "אושר ע״י מנחה",
        last_event_note: "אושר ע״י מנחה — המשחק הושלם",
        last_seen_at: now,
      };
    }

    return {
      ...player,
      override_stage: Math.max(nextOverride, player.current_stage + 1),
      current_stage: player.current_stage + 1,
      completed_stages: completedStages,
      status: "bonus_tasks_only",
      last_proof_summary: "אושר ע״י מנחה",
      last_event_note: `המנחה אישר משימת בונוס #${player.current_stage}`,
      last_seen_at: now,
    };
  }

  return {
    ...player,
    override_stage: nextOverride,
    completed_stages: completedStages,
    status: "cards_ready",
    last_proof_summary: "אושר ע״י מנחה",
    last_event_note: `המנחה אישר את שלב ${player.current_stage} — הקלפים נפתחו!`,
    last_seen_at: now,
  };
}

/**
 * סיום מוקדם יזום של השחקן ממצב BONUS_TASKS_ONLY
 */
export function finishFromBonusMode(player: PlayerRecord): PlayerRecord {
  return {
    ...player,
    status: "completed",
    last_event_note: "סיים/ה את הלוח (דילג/ה על שאר משימות הבונוס)",
    last_seen_at: new Date().toISOString(),
  };
}

/**
 * איפוס לוח והתחלת סיבוב חדש
 */
export function createNewRound(player: PlayerRecord): PlayerRecord {
  const nextRound = player.round_number + 1;
  return {
    ...player,
    round_number: nextRound,
    current_stage: 1,
    override_stage: null,
    matched_pairs: 0,
    status: "task_pending",
    board_json: createShuffledBoard(),
    completed_stages: [],
    last_proof_summary: null,
    last_event_note: `איפוס לוח — התחיל/ה סיבוב #${nextRound}`,
    last_seen_at: new Date().toISOString(),
  };
}

export const STATUS_LABELS_HE: Record<
  PlayerStatus,
  { label: string; tone: "neutral" | "teal" | "amber" | "green" | "coral" }
> = {
  task_pending: { label: "ממתין למשימה", tone: "neutral" },
  cards_ready: { label: "בחירת 2 קלפים!", tone: "coral" },
  needs_host: { label: "דרוש אישור מנחה", tone: "amber" },
  bonus_tasks_only: { label: "מצב בונוס", tone: "teal" },
  free_match: { label: "התאמה חופשית", tone: "teal" },
  completed: { label: "הושלם!", tone: "green" },
};
