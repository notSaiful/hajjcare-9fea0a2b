/**
 * Compatibility shape for older classroom helpers. Day 2–100 are intentionally
 * empty and unpublished until reviewed lesson material is supplied.
 */
export type DailyLesson = {
  day: number;
  phase: string;
  title: string;
  lesson: string;
  doctorFocus: string;
  guest: string;
  quran: string;
  hadith: string;
  revision: boolean;
  published: boolean;
};

export const dailyHajjTraining: DailyLesson[] = Array.from({ length: 100 }, (_, index) => {
  const day = index + 1;
  const isDayOne = day === 1;
  return {
    day,
    phase: isDayOne ? "Foundation" : "",
    title: isDayOne ? "Niyyah: Hajj is worship, not a trip" : `Day ${day}`,
    lesson: isDayOne ? "Niyyah: Hajj is worship, not a trip." : "",
    doctorFocus: "",
    guest: "",
    quran: "",
    hadith: "",
    revision: false,
    published: isDayOne,
  };
});
