import { describe, expect, it } from "vitest";
import {
  CLASSROOM_DAYS,
  CLASSROOM_MINUTES,
  LESSON_SECTIONS,
  createDefaultCurriculum,
  getSectionDurationTotal,
  isClassroomTimingValid,
} from "@/data/hajjClassroom";
import { mergeCompletedDays, normalizeCurriculum, safeMaterialUrl } from "@/lib/hajjClassroomStorage";

describe("100-day Hajj classroom catalogue", () => {
  it("provides exactly 100 days with eight 30-minute sections each", () => {
    const days = createDefaultCurriculum();
    expect(days).toHaveLength(CLASSROOM_DAYS);
    expect(LESSON_SECTIONS).toHaveLength(8);
    for (const day of days) {
      expect(day.sections).toHaveLength(8);
      expect(getSectionDurationTotal(day.sections)).toBe(CLASSROOM_MINUTES);
      expect(isClassroomTimingValid(day)).toBe(true);
    }
  });

  it("publishes Day 1 and keeps days 2–100 as empty unpublished shells", () => {
    const days = createDefaultCurriculum();
    expect(days[0].published).toBe(true);
    expect(days[0].title.en).toBe("Niyyah: Hajj is worship, not a trip");
    expect(days.slice(1).every((day) => !day.published)).toBe(true);
    expect(days.slice(1).every((day) => day.quiz.length === 0 && day.sections.every((section) => !section.content.en && !section.youtubeId))).toBe(true);
  });

  it("merges existing local completion progress without a server account", () => {
    expect(mergeCompletedDays([1, 3, 101], [2, 3, 0])).toEqual([1, 2, 3]);
  });

  it("preserves only the existing Day 1 YouTube IDs", () => {
    const dayOne = createDefaultCurriculum()[0];
    expect(dayOne.sections.map(({ youtubeId }) => youtubeId).filter(Boolean).sort()).toEqual([
      "J76Dtc0MePA",
      "NMoEj39fpxs",
      "UG5eDW33FS0",
      "ilFRBeioTv0",
      "qhHXiOIfO4k",
    ].sort());
  });

  it("does not publish a day with missing materials or invalid section totals", () => {
    const days = createDefaultCurriculum();
    const draft = {
      ...days[1],
      published: true,
      sections: days[1].sections.map((section, index) => index === 0 ? { ...section, minutes: 3 } : section),
    };
    expect(normalizeCurriculum([days[0], draft])[1].published).toBe(false);
    const withMaterialButBadTiming = {
      ...draft,
      sections: draft.sections.map((section, index) => index === 0 ? { ...section, minutes: 3, content: { en: "Supplied lesson" } } : section),
    };
    expect(normalizeCurriculum([days[0], withMaterialButBadTiming])[1].published).toBe(false);
  });

  it("rejects unsafe material URLs and normalizes invalid video IDs", () => {
    expect(safeMaterialUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeMaterialUrl("http://example.org/lesson.mp4")).toBeUndefined();
    expect(safeMaterialUrl("//example.org/lesson.mp4")).toBeUndefined();
    expect(safeMaterialUrl("/training/lesson.mp4")).toBe("/training/lesson.mp4");
    expect(safeMaterialUrl("https://cdn.example.org/lesson.mp4")).toBe("https://cdn.example.org/lesson.mp4");

    const days = createDefaultCurriculum();
    const manipulated = structuredClone(days[0]);
    manipulated.sections[0].youtubeId = "not-a-youtube-id";
    const normalized = normalizeCurriculum([manipulated]);
    expect(normalized[0].sections[0].youtubeId).toBeUndefined();
  });
});
