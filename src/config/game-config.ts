import type { StageDefinition } from "@/types/game";

/**
 * קובץ הגדרות מרכזי למשחק יום ההולדת.
 * ניתן לערוך כאן בקלות את שם החוגג/ת, הקלפים, השאלות, הקוד הסודי ותמונות ציר הזמן.
 */
export const BIRTHDAY_CONFIG = {
  celebrantName: "מושקי",
  eventTitle: "חגיגת יום ההולדת",
  eventSubtitle: "משחק הזיכרון והמשימות האישי",
  totalPairs: 5,
  totalStages: 10,
  /** קוד חדר אופציונלי (ניתן להגדיר גם ב-NEXT_PUBLIC_EVENT_CODE) */
  optionalEventCode: process.env.NEXT_PUBLIC_EVENT_CODE?.trim() ?? "",

  /** 5 זוגות קלפים ללוח הזיכרון (10 קלפים בסך הכול) */
  cardPairs: [
    {
      pairId: "trike",
      label: "טיול בתלת אופן",
      image: "/game/cards/trike.jpg",
    },
    {
      pairId: "farm",
      label: "ביקור בחווה",
      image: "/game/cards/farm.jpg",
    },
    {
      pairId: "smile",
      label: "חיוך מתוק",
      image: "/game/cards/smile.jpg",
    },
    {
      pairId: "picnic",
      label: "פיקניק בים",
      image: "/game/cards/picnic.jpg",
    },
    {
      pairId: "flowers",
      label: "בין הפרחים",
      image: "/game/cards/flowers.jpg",
    },
  ],

  /** שלב 1: סלפי עם כלת יום ההולדת ואימות AI */
  cameraTask: {
    promptHint: "עשו סלפי עם כלת יום ההולדת כך שרואים היטב את שני הפרצופים שלכם",
    geminiCriteria:
      "סלפי שבו נראים בבירור לפחות שני פרצופים, ואחד מהם הוא של ילדה קטנה כבת 3 (כלת יום ההולדת).",
    timeoutMs: 9500,
    maxRetries: 1,
  },

  /** שלב 2: משימת קול ("לחיים לחיים") */
  voiceTask: {
    targetPhrase: "לחיים לחיים",
    acceptedTokens: [
      "לחיים",
      "לחים",
      "לחיים לחיים",
      "לחיים טובים",
      "לחיים שלום",
      "לחיים מזל טוב",
      "lekhaim",
      "lchaim",
      "lachaim",
      "le chaim",
    ],
  },

  /** שלב 3: כרטיס גירוד */
  scratchTask: {
    thresholdPercent: 68,
    revealTimeoutSeconds: 18,
    hiddenHeadline: "מזל טוב ענק!",
    hiddenMessage: "תמיד כיף לחגוג ביחד — עוד רגע הופכים שני קלפים!",
  },

  /** שלב 4: צביעת SVG */
  coloringTask: {
    minRegionsColored: 5,
    totalRegions: 10,
    palette: [
      { id: "coral", name: "אלמוג", hex: "#D95338" },
      { id: "gold", name: "זהב", hex: "#E6A817" },
      { id: "teal", name: "טורקיז", hex: "#16695E" },
      { id: "berry", name: "פטל", hex: "#B83B64" },
      { id: "sky", name: "תכלת", hex: "#3B82A6" },
      { id: "cream", name: "שמנת", hex: "#F7DFB2" },
    ],
  },

  /** שלב 5: ציר זמן של 4 תמונות */
  timelineTask: {
    items: [
      {
        id: "crawling",
        year: 2024,
        title: "במיטה",
        caption: "בבית של סבא וסבתא ביתר",
        image: "/game/timeline/crawling.jpeg",
      },
      {
        id: "sitting",
        year: 2024,
        title: "תיכון וחברים",
        caption: "אופניים מתחת לעץ הסיגלון",
        image: "/game/timeline/sitting.jpeg",
      },
      {
        id: "standing",
        year: 2018,
        title: "הטיול הגדול",
        caption: "קפה מול פסגות ההרים",
        image: "/game/timeline/standing.jpeg",
      },
      {
        id: "trip",
        year: 2026,
        title: "היום — חוגגים!",
        caption: "ערב זיקוקים ויום הולדת על הגג",
        image: "/game/timeline/trip.jpeg",
      },
    ],
    initialOrder: ["standing", "crawling", "trip", "sitting"],
  },

  /** שלב 6: שאלה אמריקאית אישית */
  mcqTask: {
    question: "בלי מה מושקי לא מוכנה ללכת לישון?",
    options: [
      { id: "a", label: "הבובה/השמיכה האהובה שלה" },
      { id: "b", label: "סיפור לפני השינה" },
      { id: "c", label: "בקבוק מים חמים" },
      { id: "d", label: "חיבוק מאבא ואמא" },
    ],
    correctOptionId: "c",
    maxWrongAttempts: 2,
  },

  /** שלב 7: ברכה קצרה */
  blessingTask: {
    minLength: 20,
    maxLength: 120,
    placeholder: "כתבו ברכה קצרה, מצחיקה או מרגשת ליום ההולדת...",
  },

  /** שלב 8: הדבקת מדבקות על תמונה */
  stickersTask: {
    sceneImage: "/game/stickers/scene.jpg",
    minStickers: 1,
    stickers: [
      { id: "crown", label: "כתר", emoji: "👑" },
      { id: "cake", label: "עוגה", emoji: "🎂" },
      { id: "balloon", label: "בלון", emoji: "🎈" },
      { id: "sparkle", label: "זיקוק", emoji: "✨" },
      { id: "heart", label: "לב", emoji: "❤️" },
      { id: "cheers", label: "לחיים", emoji: "🥂" },
    ],
  },

  /** שלב 9: קוד סיפור אישי */
  codeTask: {
    secretCode: "22484",
    prompt: "מה תאריך הלידה העברי ב 5 ספרות",
    hintAfterTwoMisses: "רמז: כב = 22, טבת חודש רביעי, שנת פד = 84 😉",
  },

  /** שלב 10: מחיאות כפיים מהירות */
  tapBurstTask: {
    durationSeconds: 7,
    targetTaps: 18,
  },
} as const;

export const STAGES: StageDefinition[] = [
  {
    stage: 1,
    kind: "camera",
    title: "סלפי עם כלת יום ההולדת",
    shortTitle: "סלפי AI",
    instruction:
      "צלמו סלפי ביחד עם כלת יום ההולדת כך שרואים את שני הפרצופים. הבינה המלאכותית תאשר מיד!",
    badgeText: "סלפי + AI",
  },
  {
    stage: 2,
    kind: "voice",
    title: "הרימו כוסית: ״לחיים לחיים״",
    shortTitle: "לחיים בקול",
    instruction:
      "לחצו על המיקרופון ואימרו בקול רם וברור: ״לחיים לחיים״.",
    badgeText: "זיהוי קול",
  },
  {
    stage: 3,
    kind: "scratch",
    title: "כרטיס גירוד חגיגי",
    shortTitle: "כרטיס גירוד",
    instruction:
      "גרדו את הכרטיס עם האצבע עד שייחשף המסר החבוי מתחת.",
    badgeText: "גירוד מגע",
  },
  {
    stage: 4,
    kind: "coloring",
    title: "צובעים את העוגה של מושקי",
    shortTitle: "צביעת עוגה",
    instruction:
      "בחרו צבע מהפלטה והקישו על לפחות 5 חלקים באיור (הכתר, הבלונים והעוגה של מושקי) כדי לצבוע אותם.",
    badgeText: "צביעת SVG",
  },
  {
    stage: 5,
    kind: "timeline",
    title: "מסדרים את ציר הזמן",
    shortTitle: "ציר זמן",
    instruction:
      "סדרו את 4 התמונות מהעבר הרחוק (למעלה) ועד לחגיגה של היום (למטה).",
    badgeText: "סדר כרונולוגי",
  },
  {
    stage: 6,
    kind: "mcq",
    title: "שאלת טריוויה אישית",
    shortTitle: "שאלת טריוויה",
    instruction: "בחרו את התשובה הכי נכונה על מושקי.",
    badgeText: "שאלה אמריקאית",
  },
  {
    stage: 7,
    kind: "blessing",
    title: "ברכה קצרה מהלב",
    shortTitle: "ברכה אישית",
    instruction: "כתבו ברכת יום הולדת קצרה (20 עד 120 תווים) שתישמר למזכרת.",
    badgeText: "ברכה כתובה",
  },
  {
    stage: 8,
    kind: "stickers",
    title: "מקשטים את התמונה במדבקות",
    shortTitle: "מדבקות",
    instruction: "גררו או הקישו כדי להדביק לפחות מדבקה אחת על פינת הצילום.",
    badgeText: "הדבקת מדבקות",
  },
  {
    stage: 9,
    kind: "code",
    title: "פצחו את הקוד הסודי",
    shortTitle: "קוד סודי",
    instruction: "הקלידו את הקוד בן 5 הספרות!",
    badgeText: "קוד סיפור",
  },
  {
    stage: 10,
    kind: "tap_burst",
    title: "סערת מחיאות כפיים!",
    shortTitle: "מחיאות כפיים",
    instruction: "הקישו הכי מהר שאפשר במשך 7 שניות והרימו את האווירה!",
    badgeText: "ספרינט הקשות",
  },
];

export function getStageDefinition(stage: number): StageDefinition {
  const clamped = Math.max(1, Math.min(STAGES.length, stage));
  return STAGES[clamped - 1];
}
