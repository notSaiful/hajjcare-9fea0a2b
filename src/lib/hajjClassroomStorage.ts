import {
  CLASSROOM_CONTENT_STORAGE_KEY,
  CLASSROOM_MINUTES,
  LESSON_SECTIONS,
  createDefaultCurriculum,
  getSectionDurationTotal,
  type ClassroomDay,
  type ClassroomQuizQuestion,
  type ClassroomSection,
  type LessonSectionKey,
  type LocalizedText,
} from "@/data/hajjClassroom";

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const SECTION_KEYS = new Set<string>(LESSON_SECTIONS.map(({ key }) => key));
export function mergeCompletedDays(...groups: number[][]): number[] {
  return [...new Set(groups.flat().filter((day) => Number.isInteger(day) && day >= 1 && day <= 100))].sort((a, b) => a - b);
}

const own = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const shortText = (value: unknown, max = 8000): string =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

export function safeMaterialUrl(value: unknown): string | undefined {
  const candidate = shortText(value, 2048);
  if (!candidate || /[\u0000-\u001f\\]/.test(candidate)) return undefined;
  if (candidate.startsWith("/") && !candidate.startsWith("//")) return candidate;
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

function normalizeLocalized(value: unknown, fallback: LocalizedText, allowEmpty = false): LocalizedText {
  if (!own(value)) return fallback;
  return {
    en: typeof value.en === "string" ? (allowEmpty ? shortText(value.en, 500) : shortText(value.en, 500) || fallback.en) : fallback.en,
    ...(typeof value.hi === "string" && value.hi.trim() ? { hi: shortText(value.hi, 500) } : {}),
    ...(typeof value.ur === "string" && value.ur.trim() ? { ur: shortText(value.ur, 500) } : {}),
  };
}

function normalizeQuiz(value: unknown): ClassroomQuizQuestion[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 20).flatMap((item) => {
    if (!own(item)) return [];
    const question = shortText(item.question, 1000);
    const options = Array.isArray(item.options)
      ? item.options.slice(0, 6).map((option) => shortText(option, 500)).filter(Boolean)
      : [];
    const answerIndex = item.answerIndex;
    if (!question || options.length < 2 || !Number.isInteger(answerIndex) || (answerIndex as number) < 0 || (answerIndex as number) >= options.length) return [];
    return [{ question, options, answerIndex: answerIndex as number }];
  });
}

function normalizeSection(value: unknown, fallback: ClassroomSection): ClassroomSection {
  if (!own(value) || !SECTION_KEYS.has(String(value.key))) return fallback;
  const minutes = Number.isInteger(value.minutes) && Number(value.minutes) >= 0 && Number(value.minutes) <= CLASSROOM_MINUTES
    ? Number(value.minutes)
    : fallback.minutes;
  const content = normalizeLocalized(value.content, fallback.content, true);
  const youtubeId = typeof value.youtubeId === "string" && YOUTUBE_ID.test(value.youtubeId.trim())
    ? value.youtubeId.trim()
    : undefined;
  const mobileMp4 = safeMaterialUrl(value.mobileMp4);
  const desktopMp4 = safeMaterialUrl(value.desktopMp4);
  const captionsVtt = safeMaterialUrl(value.captionsVtt);
  return {
    key: value.key as LessonSectionKey,
    minutes,
    content,
    ...(youtubeId ? { youtubeId } : {}),
    ...(mobileMp4 ? { mobileMp4 } : {}),
    ...(desktopMp4 ? { desktopMp4 } : {}),
    ...(captionsVtt ? { captionsVtt } : {}),
  };
}

export function dayHasActualMaterials(day: ClassroomDay): boolean {
  return Boolean(day.studyPdfUrl) || day.sections.some((section) =>
    Boolean(section.content.en.trim() || section.content.hi?.trim() || section.content.ur?.trim() ||
      section.youtubeId || section.mobileMp4 || section.desktopMp4 || section.captionsVtt),
  ) || day.quiz.length > 0;
}

export function normalizeCurriculum(value: unknown): ClassroomDay[] {
  const defaults = createDefaultCurriculum();
  if (!Array.isArray(value)) return defaults;
  const byDay = new Map<number, unknown>();
  for (const item of value) {
    if (own(item) && Number.isInteger(item.day) && Number(item.day) >= 1 && Number(item.day) <= defaults.length) {
      byDay.set(Number(item.day), item);
    }
  }

  return defaults.map((fallback) => {
    const source = byDay.get(fallback.day);
    if (!own(source)) return fallback;
    const suppliedSections = Array.isArray(source.sections) ? source.sections : [];
    const sectionByKey = new Map<string, unknown>();
    suppliedSections.forEach((section) => {
      if (own(section) && SECTION_KEYS.has(String(section.key))) sectionByKey.set(String(section.key), section);
    });
    const sections = fallback.sections.map((section) => normalizeSection(sectionByKey.get(section.key), section));
    const studyPdfUrl = safeMaterialUrl(source.studyPdfUrl);
    const title = normalizeLocalized(source.title, fallback.title);
    const day: ClassroomDay = {
      day: fallback.day,
      published: source.published === true,
      title,
      sections,
      quiz: normalizeQuiz(source.quiz),
      ...(shortText(source.teacherName, 200) ? { teacherName: shortText(source.teacherName, 200) } : {}),
      ...(studyPdfUrl ? { studyPdfUrl } : {}),
    };
    if (getSectionDurationTotal(day.sections) !== CLASSROOM_MINUTES || !dayHasActualMaterials(day)) {
      day.published = false;
    }
    return day;
  });
}

export function readStoredCurriculum(): ClassroomDay[] {
  try {
    const raw = localStorage.getItem(CLASSROOM_CONTENT_STORAGE_KEY);
    return raw ? normalizeCurriculum(JSON.parse(raw)) : createDefaultCurriculum();
  } catch {
    return createDefaultCurriculum();
  }
}

export function saveStoredCurriculum(days: ClassroomDay[]): void {
  localStorage.setItem(CLASSROOM_CONTENT_STORAGE_KEY, JSON.stringify(normalizeCurriculum(days)));
}
