import type { StageDefinition } from "@/types/game";

/**
 * קובץ הגדרות מרכזי למשחק יום ההולדת.
 * ניתן לערוך כאן בקלות את שם החוגג/ת, הקלפים, השאלות, הקוד הסודי ותמונות ציר הזמן.
 */
export const BIRTHDAY_CONFIG = {
  celebrantName: "נועה",
  eventTitle: "חגיגת יום ההולדת",
  eventSubtitle: "משחק הזיכרון והמשימות האישי",
  totalPairs: 5,
  totalStages: 10,
  /** קוד חדר אופציונלי (ניתן להגדיר גם ב-NEXT_PUBLIC_EVENT_CODE) */
  optionalEventCode: process.env.NEXT_PUBLIC_EVENT_CODE?.trim() ?? "",

  /** 5 זוגות קלפים ללוח הזיכרון (10 קלפים בסך הכול) */
  cardPairs: [
    {
      pairId: "cake",
      label: "עוגת יום ההולדת",
      image: "/game/cards/cake.jpg",
    },
    {
      pairId: "toast",
      label: "לחיים!",
      image: "/game/cards/toast.jpg",
    },
    {
      pairId: "travel",
      label: "חופשה בים",
      image: "/game/cards/travel.jpg",
    },
    {
      pairId: "music",
      label: "גיטרה ומוזיקה",
      image: "/game/cards/music.jpg",
    },
    {
      pairId: "gift",
      label: "מתנה עטופה",
      image: "/game/cards/gift.jpg",
    },
  ],

  /** שלב 1: צילום ואימות AI */
  cameraTask: {
    promptHint: "צלמו חיוך גדול, כוסית לחיים, עוגה או רגע שמח מהחגיגה",
    geminiCriteria:
      "תמונה מהחגיגה הכוללת אדם מחייך, קבוצת חברים, משקה/כוסית, אוכל חגיגי, עוגה, בלונים או קישוט יום הולדת.",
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
    totalRegions: 8,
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
        id: "childhood",
        year: 1998,
        title: "ילדות ובועות סבון",
        caption: "התלת-אופן האדום בחצר",
        image: "/game/timeline/childhood.jpg",
      },
      {
        id: "school",
        year: 2010,
        title: "תיכון וחברים",
        caption: "אופניים מתחת לעץ הסיגלון",
        image: "/game/timeline/school.jpg",
      },
      {
        id: "trip",
        year: 2018,
        title: "הטיול הגדול",
        caption: "קפה מול פסגות ההרים",
        image: "/game/timeline/trip.jpg",
      },
      {
        id: "today",
        year: 2026,
        title: "היום — חוגגים!",
        caption: "ערב זיקוקים ויום הולדת על הגג",
        image: "/game/timeline/today.jpg",
      },
    ],
    initialOrder: ["trip", "childhood", "today", "school"],
  },

  /** שלב 6: שאלה אמריקאית אישית */
  mcqTask: {
    question: "מה הבילוי האהוב ביותר על כלת/חתן השמחה בשבת בבוקר?",
    options: [
      { id: "a", label: "קפה טוב וטיול קליל מול הים" },
      { id: "b", label: "ספונג׳ה ב-6:00 בבוקר" },
      { id: "c", label: "ישיבת זום של שלוש שעות" },
      { id: "d", label: "עמידה בפקק באיילון" },
    ],
    correctOptionId: "a",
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
    secretCode: "1996",
    prompt: "מהי שנת הלידה / הקוד הסודי של הסיפור האישי? (4 תווים)",
    hintAfterTwoMisses: "רמז: השנה מתחילה ב-19 ומסתיימת ב-96 😉",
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
    title: "צלמו רגע מהחגיגה",
    shortTitle: "צילום AI",
    instruction:
      "צלמו תמונה חגיגית מהאירוע (חיוך, כוסית או קישוט). הבינה המלאכותית תאשר מיד!",
    badgeText: "מצלמה + AI",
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
    title: "צובעים את עוגת יום ההולדת",
    shortTitle: "צביעת עוגה",
    instruction:
      "בחרו צבע מהפלטה והקישו על לפחות 5 חלקים באיור כדי לצבוע אותו.",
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
    instruction: "בחרו את התשובה הכי נכונה על בעל/ת השמחה.",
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
    instruction: "הקלידו את הקוד בן 4 הספרות מתוך הסיפור האישי.",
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
