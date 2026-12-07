export const CLASSROOM_DAYS = 100;
export const CLASSROOM_MINUTES = 30;

export const LESSON_SECTIONS = [
  { key: "quran", minutes: 2 },
  { key: "hadith", minutes: 2 },
  { key: "dua", minutes: 2 },
  { key: "mainLesson", minutes: 10 },
  { key: "doctor", minutes: 5 },
  { key: "naat", minutes: 4 },
  { key: "preparation", minutes: 2 },
  { key: "quiz", minutes: 3 },
] as const;

export type LessonSectionKey = (typeof LESSON_SECTIONS)[number]["key"];
export type LocalizedText = { en: string; hi?: string; ur?: string };

export interface ClassroomSection {
  key: LessonSectionKey;
  minutes: number;
  content: LocalizedText;
  youtubeId?: string;
  mobileMp4?: string;
  desktopMp4?: string;
  captionsVtt?: string;
}

export interface ClassroomQuizQuestion {
  question: string;
  options: string[];
  answerIndex: number;
}

export interface ClassroomDay {
  day: number;
  published: boolean;
  title: LocalizedText;
  teacherName?: string;
  studyPdfUrl?: string;
  sections: ClassroomSection[];
  quiz: ClassroomQuizQuestion[];
}

export const CLASSROOM_CONTENT_STORAGE_KEY = "hajcare-classroom-content-v1";
export const CLASSROOM_PROGRESS_KEY = "hajcare-classroom-completed-v1";
export const CLASSROOM_RESUME_KEY = "hajcare-classroom-last-day-v1";
export const CLASSROOM_QUIZ_SCORES_KEY = "hajcare-classroom-quiz-scores-v1";

const sectionText = (key: LessonSectionKey, text = ""): ClassroomSection => ({
  key,
  minutes: LESSON_SECTIONS.find((section) => section.key === key)?.minutes ?? 0,
  content: { en: text },
});

export function createDefaultCurriculum(): ClassroomDay[] {
  const days = Array.from({ length: CLASSROOM_DAYS }, (_, index): ClassroomDay => ({
    day: index + 1,
    published: false,
    title: { en: `Day ${index + 1}` },
    sections: LESSON_SECTIONS.map(({ key }) => sectionText(key)),
    quiz: [],
  }));

  const dayOne = days[0];
  dayOne.published = true;
  dayOne.title = {
    en: "Niyyah: Hajj is worship, not a trip",
    hi: "नीयत: हज इबादत है, यात्रा नहीं",
    ur: "نیت: حج عبادت ہے، محض سفر نہیں",
  };
  dayOne.sections = [
    { ...sectionText("quran", "Day 1 Qur'an recitation video."), youtubeId: "ilFRBeioTv0" },
    {
      ...sectionText("hadith", "Actions are judged by intentions, and each person will have what they intended.\nSahih al-Bukhari: 1"),
      youtubeId: "UG5eDW33FS0",
    },
    sectionText("dua"),
    sectionText("mainLesson", "Niyyah: Hajj is worship, not a trip."),
    { ...sectionText("doctor", "Day 1 Doctor Corner video."), youtubeId: "qhHXiOIfO4k" },
    { ...sectionText("naat", "Day 1 Hamd & Naat video."), youtubeId: "J76Dtc0MePA" },
    sectionText("preparation"),
    { ...sectionText("quiz", "Day 1 Quiz & Revision video."), youtubeId: "NMoEj39fpxs" },
  ];
  dayOne.quiz = [
    {
      question: "Hajj is primarily:",
      options: ["Worship", "A sightseeing trip"],
      answerIndex: 0,
    },
    {
      question: "According to the Day 1 hadith, actions are judged by:",
      options: ["Intentions", "The length of the journey"],
      answerIndex: 0,
    },
  ];
  return days;
}

export const defaultClassroomCurriculum = createDefaultCurriculum();

export function getSectionDurationTotal(sections: Pick<ClassroomSection, "minutes">[]): number {
  return sections.reduce((total, section) => total + section.minutes, 0);
}

export function isClassroomTimingValid(day: Pick<ClassroomDay, "sections">): boolean {
  return day.sections.length === LESSON_SECTIONS.length &&
    day.sections.every((section) => Number.isInteger(section.minutes) && section.minutes >= 0) &&
    getSectionDurationTotal(day.sections) === CLASSROOM_MINUTES;
}

export function getLocalizedText(text: LocalizedText, language: string): string {
  if (language === "hi" && text.hi) return text.hi;
  if (language === "ur" && text.ur) return text.ur;
  return text.en;
}
