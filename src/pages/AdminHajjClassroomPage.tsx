import { useMemo, useState } from "react";
import { Download, Save, Upload } from "lucide-react";
import { SimpleHeader } from "@/components/SimpleHeader";
import { SEO } from "@/components/SEO";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  CLASSROOM_CONTENT_STORAGE_KEY,
  CLASSROOM_DAYS,
  CLASSROOM_MINUTES,
  LESSON_SECTIONS,
  getSectionDurationTotal,
  type ClassroomDay,
  type ClassroomQuizQuestion,
} from "@/data/hajjClassroom";
import { dayHasActualMaterials, normalizeCurriculum, readStoredCurriculum, saveStoredCurriculum } from "@/lib/hajjClassroomStorage";

const fieldClass = "min-h-12 w-full rounded-xl border bg-background px-3 py-2 text-base";
const sectionNames: Record<string, string> = {
  quran: "Quran Recitation",
  hadith: "Hadith",
  dua: "Dua",
  mainLesson: "Hajj Arkan and Main Lesson",
  doctor: "Doctor Corner",
  naat: "Naat",
  preparation: "Preparation and Questions",
  quiz: "Quiz and Revision",
};

export default function AdminHajjClassroomPage() {
  const [days, setDays] = useState<ClassroomDay[]>(readStoredCurriculum);
  const [selectedDay, setSelectedDay] = useState(1);
  const [message, setMessage] = useState("");
  const [quizError, setQuizError] = useState("");
  const [quizDraft, setQuizDraft] = useState(() => JSON.stringify(days[0]?.quiz ?? [], null, 2));
  const day = days[selectedDay - 1];
  const totalMinutes = useMemo(() => day ? getSectionDurationTotal(day.sections) : 0, [day]);
  const publishReady = Boolean(day && totalMinutes === CLASSROOM_MINUTES && dayHasActualMaterials(day));

  const replaceDay = (update: (current: ClassroomDay) => ClassroomDay) => {
    setDays((current) => current.map((item) => item.day === selectedDay ? update(item) : item));
    setMessage("");
  };

  const setTitle = (language: "en" | "hi" | "ur", value: string) => replaceDay((current) => ({
    ...current,
    title: { ...current.title, [language]: value },
  }));

  const updateQuizDraft = (value: string) => {
    setQuizDraft(value);
    try {
      const parsed: unknown = JSON.parse(value);
      if (!Array.isArray(parsed)) throw new Error("Quiz data must be a JSON array.");
      setQuizError("");
      replaceDay((current) => ({ ...current, quiz: parsed as ClassroomQuizQuestion[] }));
    } catch {
      setQuizError("Quiz JSON is not valid yet. Correct it before saving.");
    }
  };

  const save = () => {
    if (!day || totalMinutes !== CLASSROOM_MINUTES) {
      setMessage("Section timings must total exactly 30 minutes before saving.");
      return;
    }
    if (quizError) {
      setMessage("Fix the quiz JSON before saving.");
      return;
    }
    const normalized = normalizeCurriculum(days);
    try {
      saveStoredCurriculum(normalized);
      setDays(normalized);
      setMessage("Saved in this browser. Export the JSON and include it in a reviewed site release to share it with all students.");
      window.dispatchEvent(new Event("hajcare-classroom-content-updated"));
    } catch {
      setMessage("Could not save in this browser. Check available local storage and try again.");
    }
  };

  const exportContent = () => {
    const blob = new Blob([JSON.stringify(normalizeCurriculum(days), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "hajcare-classroom-content.json";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const importContent = async (file?: File) => {
    if (!file) return;
    try {
      const imported: unknown = JSON.parse(await file.text());
      const normalized = normalizeCurriculum(imported);
      setDays(normalized);
      setSelectedDay(1);
      setQuizDraft(JSON.stringify(normalized[0]?.quiz ?? [], null, 2));
      setMessage("Imported as a local draft. Review timings and supplied materials, then save.");
    } catch {
      setMessage("That file is not valid classroom JSON.");
    }
  };

  const changeSelectedDay = (nextDay: number) => {
    setSelectedDay(nextDay);
    setQuizError("");
    setQuizDraft(JSON.stringify(days[nextDay - 1]?.quiz ?? [], null, 2));
  };

  return (
    <div className="min-h-screen bg-background">
      <SimpleHeader />
      <SEO title="Hajj Classroom Content Manager" description="Edit local classroom lesson drafts." path="/admin/hajj-classroom" />
      <main className="container mx-auto max-w-6xl space-y-5 px-4 py-6 sm:py-10">
        <header>
          <Badge>Authorized administration</Badge>
          <h1 className="mt-3 text-3xl font-bold">100-Day Classroom Content</h1>
          <p className="mt-2 text-base text-muted-foreground">Edit supplied material, timings, media, study sheets, teachers, and quiz questions.</p>
        </header>

        <Card className="border-amber-400 bg-amber-50 dark:bg-amber-950/30">
          <CardContent className="space-y-2 p-4 text-base leading-relaxed">
            <p className="font-bold">Local draft storage only</p>
            <p>This editor saves to this browser and device. It does not publish changes to other visitors. No database schema or production data is changed. Export the JSON for review and a site release; shared online editing requires an approved backend schema.</p>
            <p>Only enter real supplied materials. The public catalogue hides unpublished days. Never enter service keys or administrator credentials here.</p>
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
          <Card>
            <CardContent className="p-3">
              <p className="px-2 py-2 text-sm font-bold">Days 1–{CLASSROOM_DAYS}</p>
              <div className="grid max-h-[60vh] grid-cols-4 gap-1 overflow-y-auto sm:grid-cols-5 lg:grid-cols-3">
                {Array.from({ length: CLASSROOM_DAYS }, (_, index) => {
                  const number = index + 1;
                  const item = days[index];
                  return <button key={number} type="button" onClick={() => changeSelectedDay(number)} aria-pressed={selectedDay === number} className={`min-h-11 rounded-lg border px-2 text-sm font-semibold ${selectedDay === number ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-primary/5"}`}>
                    {number}{item?.published ? " · ✓" : ""}
                  </button>;
                })}
              </div>
            </CardContent>
          </Card>

          {day && <Card>
            <CardContent className="space-y-5 p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-bold">Day {day.day}</h2>
                <Badge variant={day.published ? "default" : "secondary"}>{day.published ? "Published in this browser" : "Unpublished draft"}</Badge>
              </div>

              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="mb-2 text-lg font-bold">Titles</legend>
                <label className="space-y-1 text-sm font-semibold">English title<input className={fieldClass} value={day.title.en} onChange={(event) => setTitle("en", event.target.value)} /></label>
                <label className="space-y-1 text-sm font-semibold">Hindi title<input className={fieldClass} value={day.title.hi ?? ""} onChange={(event) => setTitle("hi", event.target.value)} /></label>
                <label className="space-y-1 text-sm font-semibold sm:col-span-2">Urdu title<input dir="rtl" className={fieldClass} value={day.title.ur ?? ""} onChange={(event) => setTitle("ur", event.target.value)} /></label>
                <label className="space-y-1 text-sm font-semibold">Teacher name (optional)<input className={fieldClass} value={day.teacherName ?? ""} onChange={(event) => replaceDay((current) => ({ ...current, teacherName: event.target.value }))} /></label>
                <label className="space-y-1 text-sm font-semibold">Study sheet PDF URL (optional)<input type="url" className={fieldClass} placeholder="https://… or /documents/…" value={day.studyPdfUrl ?? ""} onChange={(event) => replaceDay((current) => ({ ...current, studyPdfUrl: event.target.value }))} /></label>
              </fieldset>

              <section className="space-y-3" aria-labelledby="timing-heading">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 id="timing-heading" className="text-lg font-bold">Section timings</h3>
                  <p className={`font-bold ${totalMinutes === CLASSROOM_MINUTES ? "text-primary" : "text-destructive"}`}>{totalMinutes}/{CLASSROOM_MINUTES} minutes</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {LESSON_SECTIONS.map(({ key }) => {
                    const section = day.sections.find((item) => item.key === key)!;
                    return <label key={key} className="flex min-h-12 items-center justify-between gap-3 rounded-xl border p-3 text-sm font-semibold">
                      <span>{sectionNames[key]} · {section.minutes} min</span>
                      <input aria-label={`${sectionNames[key]} duration`} type="number" min={0} max={CLASSROOM_MINUTES} step={1} className="min-h-11 w-20 rounded-lg border bg-background px-2 text-center text-base" value={section.minutes} onChange={(event) => replaceDay((current) => ({
                        ...current,
                        sections: current.sections.map((item) => item.key === key ? { ...item, minutes: Number(event.target.value) } : item),
                      }))} />
                    </label>;
                  })}
                </div>
              </section>

              <section className="space-y-4" aria-labelledby="materials-heading">
                <h3 id="materials-heading" className="text-lg font-bold">Eight lesson sections and materials</h3>
                {LESSON_SECTIONS.map(({ key }) => {
                  const section = day.sections.find((item) => item.key === key)!;
                  return <fieldset key={key} className="space-y-3 rounded-2xl border p-4">
                    <legend className="px-1 font-bold">{sectionNames[key]}</legend>
                    <label className="block space-y-1 text-sm font-semibold">Lesson text (English)
                      <textarea rows={3} className={fieldClass} value={section.content.en} onChange={(event) => replaceDay((current) => ({ ...current, sections: current.sections.map((item) => item.key === key ? { ...item, content: { ...item.content, en: event.target.value } } : item) }))} />
                    </label>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-1 text-sm font-semibold">Hindi text<textarea rows={2} className={fieldClass} value={section.content.hi ?? ""} onChange={(event) => replaceDay((current) => ({ ...current, sections: current.sections.map((item) => item.key === key ? { ...item, content: { ...item.content, hi: event.target.value } } : item) }))} /></label>
                      <label className="space-y-1 text-sm font-semibold">Urdu text<textarea dir="rtl" rows={2} className={fieldClass} value={section.content.ur ?? ""} onChange={(event) => replaceDay((current) => ({ ...current, sections: current.sections.map((item) => item.key === key ? { ...item, content: { ...item.content, ur: event.target.value } } : item) }))} /></label>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-1 text-sm font-semibold">YouTube video ID<input className={fieldClass} value={section.youtubeId ?? ""} placeholder="11-character ID from a supplied recording" onChange={(event) => replaceDay((current) => ({ ...current, sections: current.sections.map((item) => item.key === key ? { ...item, youtubeId: event.target.value.trim() || undefined } : item) }))} /></label>
                      <label className="space-y-1 text-sm font-semibold">Mobile vertical MP4 URL<input type="url" className={fieldClass} placeholder="Supplied 9:16 MP4 URL or local path" value={section.mobileMp4 ?? ""} onChange={(event) => replaceDay((current) => ({ ...current, sections: current.sections.map((item) => item.key === key ? { ...item, mobileMp4: event.target.value || undefined } : item) }))} /></label>
                      <label className="space-y-1 text-sm font-semibold">Desktop horizontal MP4 URL<input type="url" className={fieldClass} placeholder="Supplied 16:9 MP4 URL or local path" value={section.desktopMp4 ?? ""} onChange={(event) => replaceDay((current) => ({ ...current, sections: current.sections.map((item) => item.key === key ? { ...item, desktopMp4: event.target.value || undefined } : item) }))} /></label>
                      <label className="space-y-1 text-sm font-semibold">Captions VTT URL<input type="url" className={fieldClass} placeholder="Supplied captions file URL" value={section.captionsVtt ?? ""} onChange={(event) => replaceDay((current) => ({ ...current, sections: current.sections.map((item) => item.key === key ? { ...item, captionsVtt: event.target.value || undefined } : item) }))} /></label>
                    </div>
                  </fieldset>;
                })}
              </section>

              <section className="space-y-2">
                <label htmlFor="quiz-json" className="text-lg font-bold">Quiz questions (JSON)</label>
                <textarea id="quiz-json" rows={8} spellCheck={false} className={`${fieldClass} font-mono text-sm`} value={quizDraft} onChange={(event) => updateQuizDraft(event.target.value)} />
                <p className="text-sm text-muted-foreground">Use an array of objects with question, options, and answerIndex fields. Do not add unsourced religious references.</p>
                {quizError && <p role="alert" className="text-sm font-semibold text-destructive">{quizError}</p>}
              </section>

              <label className={`flex min-h-12 items-start gap-3 rounded-xl border p-3 text-base ${publishReady ? "" : "opacity-70"}`}>
                <input type="checkbox" className="mt-1 h-5 w-5 accent-primary" checked={day.published} disabled={!publishReady} onChange={(event) => replaceDay((current) => ({ ...current, published: event.target.checked }))} />
                <span><b>Publish this day in this browser</b><br /><span className="text-sm text-muted-foreground">Requires actual supplied lesson material and timings totaling exactly 30 minutes. {publishReady ? "Ready." : "Add actual materials and correct the total first."}</span></span>
              </label>

              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button type="button" onClick={save} disabled={totalMinutes !== CLASSROOM_MINUTES || Boolean(quizError)} className="min-h-12 text-base"><Save className="mr-2 h-5 w-5" />Save local draft</Button>
                <Button type="button" variant="outline" onClick={exportContent} className="min-h-12 text-base"><Download className="mr-2 h-5 w-5" />Export JSON</Button>
                <label className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-md border px-4 text-base font-medium hover:bg-accent">
                  <Upload className="mr-2 h-5 w-5" />Import JSON
                  <input type="file" accept="application/json,.json" className="sr-only" onChange={(event) => void importContent(event.target.files?.[0])} />
                </label>
              </div>
              {message && <p role="status" className="rounded-xl bg-muted p-3 text-sm leading-relaxed">{message}</p>}
              <p className="break-all text-xs text-muted-foreground">Browser storage key: {CLASSROOM_CONTENT_STORAGE_KEY}</p>
            </CardContent>
          </Card>}
        </div>
      </main>
    </div>
  );
}
