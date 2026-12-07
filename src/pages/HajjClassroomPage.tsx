import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, CheckCircle2, Circle, ExternalLink, MessageCircle, PlayCircle, Stethoscope } from "lucide-react";
import { SimpleHeader } from "@/components/SimpleHeader";
import { SEO } from "@/components/SEO";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { useLanguage, type Language } from "@/contexts/LanguageContext";
import { getZoyaLanguage } from "@/lib/zoyaLanguages";
import { useTrainingCopy } from "@/lib/hajjClassroomCopy";
import {
  CLASSROOM_DAYS,
  CLASSROOM_MINUTES,
  CLASSROOM_PROGRESS_KEY,
  CLASSROOM_QUIZ_SCORES_KEY,
  CLASSROOM_RESUME_KEY,
  LESSON_SECTIONS,
  getLocalizedText,
  type ClassroomDay,
  type ClassroomSection,
  type LessonSectionKey,
} from "@/data/hajjClassroom";
import { mergeCompletedDays, readStoredCurriculum } from "@/lib/hajjClassroomStorage";
import zoyaApprovedImage from "@/assets/ai/zoya-hajj-companion.jpeg";

type ClassVideo = ClassroomSection & { day: number; sectionTitle: string };

const extraLabels: Partial<Record<Language, Partial<Record<LessonSectionKey, string>>>> = {
  en: { quran: "Quran Recitation", hadith: "Hadith", dua: "Dua", mainLesson: "Hajj Arkan and Main Lesson", doctor: "Doctor Corner", naat: "Naat", preparation: "Preparation and Questions", quiz: "Quiz and Revision" },
  hi: { quran: "क़ुरआन पाठ", hadith: "हदीस", dua: "दुआ", mainLesson: "हज के अरकान और मुख्य पाठ", doctor: "डॉक्टर कॉर्नर", naat: "नात", preparation: "तैयारी और सवाल", quiz: "क्विज़ और दोहराव" },
  ur: { quran: "قرآن کی تلاوت", hadith: "حدیث", dua: "دعا", mainLesson: "حج کے ارکان اور اہم سبق", doctor: "ڈاکٹر کارنر", naat: "نعت", preparation: "تیاری اور سوالات", quiz: "کوئز اور دہرائی" },
  ar: { quran: "تلاوة القرآن", hadith: "الحديث", dua: "الدعاء", mainLesson: "أركان الحج والدرس الرئيسي", doctor: "ركن الطبيب", naat: "المدائح", preparation: "الاستعداد والأسئلة", quiz: "اختبار ومراجعة" },
};

const sectionLabel = (key: LessonSectionKey, language: Language, legacy: ReturnType<typeof useTrainingCopy>) => {
  const exact = extraLabels[language]?.[key];
  if (exact) return exact;
  const fallback: Record<LessonSectionKey, string> = {
    quran: legacy.quran,
    hadith: legacy.hadith,
    dua: "Dua",
    mainLesson: legacy.mainLesson,
    doctor: legacy.doctor,
    naat: legacy.opening,
    preparation: "Preparation and Questions",
    quiz: legacy.quiz,
  };
  return fallback[key];
};

const stateLabels: Partial<Record<Language, { coming: string; published: string; free: string; local: string; resume: string; choose: string; noContent: string; completed: string; startVideo: string; download: string; submitQuiz: string; quizPassed: string; quizRetry: string; localOnly: string }>> = {
  en: { coming: "Coming Soon", published: "Available", free: "Free access · no login or payment required", local: "Your progress is saved in this browser on this device. It may not sync to other devices or browsers.", resume: "Resume learning", choose: "Choose a day", noContent: "Lesson material will appear here when it is supplied and published.", completed: "Mark this day complete", startVideo: "Watch lesson video", download: "Download study sheet", submitQuiz: "Check answers", quizPassed: "Quiz passed. This day is marked complete.", quizRetry: "Review the lesson and try again.", localOnly: "Progress is stored locally in this browser." },
  hi: { coming: "जल्द आ रहा है", published: "उपलब्ध", free: "निःशुल्क पहुँच · लॉगिन या भुगतान आवश्यक नहीं", local: "आपकी प्रगति इसी डिवाइस के इस ब्राउज़र में सेव होती है। यह दूसरे डिवाइस या ब्राउज़र से सिंक नहीं हो सकती।", resume: "सीखना जारी रखें", choose: "दिन चुनें", noContent: "पाठ सामग्री मिलने और प्रकाशित होने पर यहाँ दिखाई जाएगी।", completed: "इस दिन को पूरा चिह्नित करें", startVideo: "पाठ का वीडियो देखें", download: "अध्ययन पत्र डाउनलोड करें", submitQuiz: "उत्तर जाँचें", quizPassed: "क्विज़ पास हुआ। यह दिन पूरा चिह्नित है।", quizRetry: "पाठ दोहराकर फिर कोशिश करें।", localOnly: "प्रगति इसी ब्राउज़र में सेव है।" },
  ur: { coming: "جلد آرہا ہے", published: "دستیاب", free: "مفت رسائی · لاگ اِن یا ادائیگی ضروری نہیں", local: "آپ کی پیش رفت اسی ڈیوائس کے اس براؤزر میں محفوظ ہوتی ہے۔ یہ دوسرے ڈیوائس یا براؤزر سے ہم آہنگ نہیں ہو سکتی۔", resume: "سیکھنا جاری رکھیں", choose: "دن منتخب کریں", noContent: "سبق کا مواد فراہم اور شائع ہونے پر یہاں دکھایا جائے گا۔", completed: "اس دن کو مکمل نشان زد کریں", startVideo: "سبق کی ویڈیو دیکھیں", download: "مطالعہ شیٹ ڈاؤن لوڈ کریں", submitQuiz: "جوابات جانچیں", quizPassed: "کوئز پاس ہو گیا۔ یہ دن مکمل نشان زد ہے۔", quizRetry: "سبق دہرائیں اور دوبارہ کوشش کریں۔", localOnly: "پیش رفت اسی براؤزر میں محفوظ ہے۔" },
  ar: { coming: "قريباً", published: "متاح", free: "دخول مجاني · دون تسجيل أو دفع", local: "يُحفظ تقدمك في هذا المتصفح وعلى هذا الجهاز. قد لا يتزامن مع الأجهزة أو المتصفحات الأخرى.", resume: "تابع التعلم", choose: "اختر يوماً", noContent: "سيظهر محتوى الدرس هنا بعد توفيره ونشره.", completed: "ضع علامة إكمال لهذا اليوم", startVideo: "شاهد فيديو الدرس", download: "تنزيل ورقة الدراسة", submitQuiz: "تحقق من الإجابات", quizPassed: "اجتزت الاختبار وتم وضع علامة إكمال لهذا اليوم.", quizRetry: "راجع الدرس وحاول مرة أخرى.", localOnly: "يُحفظ التقدم محلياً في هذا المتصفح." },
};

function readNumberArray(key: string): number[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? [...new Set(value.filter((day): day is number => Number.isInteger(day) && day >= 1 && day <= CLASSROOM_DAYS))].sort((a, b) => a - b) : [];
  } catch {
    return [];
  }
}

function readScores(): Record<string, number> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(CLASSROOM_QUIZ_SCORES_KEY) || "{}");
    return typeof value === "object" && value !== null && !Array.isArray(value) ? value as Record<string, number> : {};
  } catch {
    return {};
  }
}

function readResumeDay(): number {
  try {
    const value = Number(localStorage.getItem(CLASSROOM_RESUME_KEY));
    return Number.isInteger(value) && value >= 1 && value <= CLASSROOM_DAYS ? value : 1;
  } catch {
    return 1;
  }
}

function VideoPlayer({ video, language }: { video: ClassVideo; language: Language }) {
  const hasLocalVideo = Boolean(video.mobileMp4 || video.desktopMp4);
  if (hasLocalVideo) {
    const onlyOne = !video.mobileMp4 || !video.desktopMp4;
    const mobile = video.mobileMp4 || video.desktopMp4;
    const desktop = video.desktopMp4 || video.mobileMp4;
    return (
      <div className={video.mobileMp4 ? "mx-auto aspect-[9/16] max-h-[72vh] overflow-hidden rounded-xl bg-black md:aspect-video md:max-h-none" : "aspect-video overflow-hidden rounded-xl bg-black"}>
        <video controls playsInline preload="metadata" className="h-full w-full object-contain" aria-label={video.sectionTitle}>
          {onlyOne ? <source src={mobile} type="video/mp4" /> : <>
            <source src={mobile} type="video/mp4" media="(max-width: 767px)" />
            <source src={desktop} type="video/mp4" media="(min-width: 768px)" />
          </>}
          {video.captionsVtt && <track kind="captions" src={video.captionsVtt} srcLang={getZoyaLanguage(language).locale} label={video.sectionTitle} default />}
          Your browser does not support HTML video.
        </video>
      </div>
    );
  }
  if (!video.youtubeId) return null;
  return (
    <div className="aspect-video overflow-hidden rounded-xl bg-black">
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.youtubeId)}?rel=0&modestbranding=1&playsinline=1&cc_load_policy=1&cc_lang_pref=${encodeURIComponent(getZoyaLanguage(language).locale)}`}
        title={`${video.sectionTitle} · Day ${video.day}`}
        className="h-full w-full"
        allow="encrypted-media; picture-in-picture; web-share"
        allowFullScreen
        loading="lazy"
      />
    </div>
  );
}

const WhatsAppQuestion = ({ day, label }: { day: number; label: string }) => {
  const message = encodeURIComponent(`Question about HajCare Hajj Training, Day ${day}`);
  return <Button asChild variant="outline" className="min-h-12 w-full sm:w-auto">
    <a href={`https://wa.me/?text=${message}`} target="_blank" rel="noopener noreferrer">
      <MessageCircle className="me-2 h-5 w-5" aria-hidden="true" />{label}
    </a>
  </Button>;
};

export default function HajjClassroomPage() {
  const { language, isRTL } = useLanguage();
  const legacy = useTrainingCopy(language);
  const labels = stateLabels[language] || stateLabels.en!;
  const [days, setDays] = useState<ClassroomDay[]>(() => []);
  const [day, setDay] = useState(readResumeDay);
  const [resumeDay, setResumeDay] = useState(readResumeDay);
  const [completed, setCompleted] = useState<number[]>(() => mergeCompletedDays(readNumberArray(CLASSROOM_PROGRESS_KEY), readNumberArray("hajcare-100-day-training-complete")));
  const [quizScores, setQuizScores] = useState<Record<string, number>>(readScores);
  const [answers, setAnswers] = useState<number[]>([]);
  const [quizMessage, setQuizMessage] = useState("");
  const [showZoya, setShowZoya] = useState(false);
  const [activeVideo, setActiveVideo] = useState<ClassVideo | null>(null);

  useEffect(() => {
    setDays(readStoredCurriculum());
    const refresh = () => setDays(readStoredCurriculum());
    window.addEventListener("storage", refresh);
    window.addEventListener("hajcare-classroom-content-updated", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("hajcare-classroom-content-updated", refresh);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CLASSROOM_PROGRESS_KEY, JSON.stringify(completed));
    } catch { /* Learning remains available for this session if storage is disabled. */ }
  }, [completed]);

  useEffect(() => {
    try {
      localStorage.setItem(CLASSROOM_QUIZ_SCORES_KEY, JSON.stringify(quizScores));
    } catch { /* Quiz scores remain in memory for this session if storage is disabled. */ }
  }, [quizScores]);

  useEffect(() => {
    try { localStorage.setItem(CLASSROOM_RESUME_KEY, String(day)); } catch { /* Resume is optional if storage is disabled. */ }
    setResumeDay(day);
    setAnswers([]);
    setQuizMessage("");
  }, [day]);

  const selectedDay = days[day - 1];
  const percentage = Math.round((completed.length / CLASSROOM_DAYS) * 100);
  const markCompleted = () => setCompleted((previous) => previous.includes(day) ? previous : [...previous, day].sort((a, b) => a - b));
  const submitQuiz = () => {
    if (!selectedDay?.published || !selectedDay.quiz.length || answers.length !== selectedDay.quiz.length || answers.some((answer) => answer < 0)) return;
    const score = selectedDay.quiz.reduce((total, question, index) => total + (question.answerIndex === answers[index] ? 1 : 0), 0);
    setQuizScores((previous) => ({ ...previous, [String(day)]: score }));
    if (score === selectedDay.quiz.length) {
      markCompleted();
      setQuizMessage(labels.quizPassed);
    } else {
      setQuizMessage(labels.quizRetry);
    }
  };

  const questionButton = language === "hi" ? "WhatsApp पर सवाल पूछें" : language === "ur" ? "WhatsApp پر سوال پوچھیں" : "Ask a question on WhatsApp";
  const videoButton = language === "hi" ? "वीडियो देखें" : language === "ur" ? "ویڈیو دیکھیں" : legacy.watch;
  const availableTitle = language === "hi" ? "क़ुरआन और हदीस लाइब्रेरी" : language === "ur" ? "قرآن اور حدیث لائبریری" : "Quran and Hadith library";
  const languageAwareTitle = selectedDay ? getLocalizedText(selectedDay.title, language) : `Day ${day}`;

  return (
    <div className="min-h-screen bg-background" dir={isRTL ? "rtl" : "ltr"}>
      <SimpleHeader />
      <SEO title={legacy.heroTitle} description={legacy.heroDescription} path="/daily-hajj-training" />
      <main className="container mx-auto max-w-6xl space-y-6 px-4 py-6 sm:py-10">
        <section className="rounded-3xl border border-primary/20 bg-gradient-to-br from-primary via-emerald-800 to-emerald-950 p-5 text-primary-foreground shadow-elevated sm:p-8">
          <Badge className="bg-amber-300 text-amber-950">{legacy.freeLearning}</Badge>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{legacy.heroTitle}</h1>
          <p className="mt-3 max-w-3xl text-lg leading-relaxed text-primary-foreground/90">{legacy.heroDescription}</p>
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-white/10 p-3 text-sm font-semibold" role="note">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />{labels.free}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button type="button" variant="secondary" className="min-h-12 text-base" onClick={() => setDay(readResumeDay())}>
              <PlayCircle className="mr-2 h-5 w-5" aria-hidden="true" />{labels.resume} · {legacy.day} {resumeDay}
            </Button>
            <Button type="button" variant="outline" className="min-h-12 border-white/50 bg-transparent text-base text-white hover:bg-white/10 hover:text-white" onClick={() => setShowZoya(true)}>
              {legacy.meetZoya}
            </Button>
          </div>
        </section>

        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-3 sm:p-4">
            <img src={zoyaApprovedImage} alt={legacy.meetZoya} className="mx-auto h-auto w-full max-w-sm rounded-2xl object-cover object-top shadow-sm" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-base font-bold">
              <span>{legacy.progress}</span>
              <span>{completed.length}/{CLASSROOM_DAYS} · {percentage}%</span>
            </div>
            <Progress value={percentage} className="h-4" aria-label={`${percentage}% complete`} />
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{labels.local}</p>
          </CardContent>
        </Card>

        <section aria-labelledby="day-calendar-heading" className="space-y-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-6 w-6 text-primary" aria-hidden="true" />
            <h2 id="day-calendar-heading" className="text-xl font-bold sm:text-2xl">{legacy.roadmap}</h2>
          </div>
          <Card>
            <CardContent className="p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <span className="flex items-center gap-1"><CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />{legacy.completed}</span>
                <span>{labels.coming}</span>
              </div>
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 md:grid-cols-10" role="group" aria-label={legacy.chooseDay}>
                {Array.from({ length: CLASSROOM_DAYS }, (_, index) => {
                  const number = index + 1;
                  const isDone = completed.includes(number);
                  const isCurrent = day === number;
                  const isPublished = Boolean(days[index]?.published);
                  return <button
                    key={number}
                    type="button"
                    aria-pressed={isCurrent}
                    aria-label={`${legacy.day} ${number}${isDone ? `, ${legacy.completed}` : ""}${isPublished ? `, ${labels.published}` : `, ${labels.coming}`}`}
                    onClick={() => setDay(number)}
                    className={`flex min-h-12 items-center justify-center gap-1 rounded-xl border text-base font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${isCurrent ? "border-primary bg-primary text-primary-foreground" : isDone ? "border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-100" : "border-border bg-card text-foreground hover:border-primary/60 hover:bg-primary/5"}`}
                  >
                    {isDone ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : !isPublished ? <Circle className="h-3 w-3 opacity-50" aria-hidden="true" /> : null}
                    {number}
                  </button>;
                })}
              </div>
            </CardContent>
          </Card>
        </section>

        {selectedDay && (
          <Card className="overflow-hidden border-primary/20 shadow-soft">
            <div className="bg-gradient-to-r from-primary to-emerald-800 px-5 py-5 text-primary-foreground sm:px-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-wide">{legacy.day} {day} · {CLASSROOM_MINUTES} {legacy.minutes}</p>
                  <h2 className="mt-1 text-2xl font-bold sm:text-3xl">{languageAwareTitle}</h2>
                </div>
                <Badge className={selectedDay.published ? "bg-emerald-100 text-emerald-950" : "bg-amber-300 text-amber-950"}>
                  {selectedDay.published ? labels.published : labels.coming}
                </Badge>
              </div>
            </div>
            <CardContent className="space-y-5 p-4 sm:p-6">
              {!selectedDay.published ? (
                <div className="rounded-2xl border border-dashed border-amber-500/50 bg-amber-50 p-5 text-lg leading-relaxed text-amber-950 dark:bg-amber-950/20 dark:text-amber-100" role="status">
                  <p className="font-bold">{labels.coming}</p>
                  <p className="mt-1 text-base">{labels.noContent}</p>
                </div>
              ) : (
                <>
                  <div className="grid gap-3">
                    {LESSON_SECTIONS.map(({ key }) => {
                      const section = selectedDay.sections.find((item) => item.key === key);
                      if (!section) return null;
                      const title = sectionLabel(key, language, legacy);
                      const content = getLocalizedText(section.content, language);
                      const hasVideo = Boolean(section.youtubeId || section.mobileMp4 || section.desktopMp4);
                      return (
                        <article key={key} className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="text-lg font-bold sm:text-xl">{title}</h3>
                            <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-bold text-primary">{section.minutes} {legacy.minutes}</span>
                          </div>
                          {content ? <p className="mt-3 whitespace-pre-line text-base leading-7 text-foreground">{content}</p> : !hasVideo && <p className="mt-3 text-base leading-7 text-muted-foreground">{labels.noContent}</p>}
                          {hasVideo && <Button type="button" className="mt-3 min-h-12 text-base" onClick={() => setActiveVideo({ ...section, day, sectionTitle: title })}>
                            <PlayCircle className="mr-2 h-5 w-5" aria-hidden="true" />{videoButton}
                          </Button>}
                          {(key === "quran" || key === "hadith") && <p className="mt-3"><Link className="text-base font-semibold text-primary underline underline-offset-4" to="/hajj-training-videos">{availableTitle}</Link></p>}
                          {key === "dua" && <p className="mt-3"><Link className="text-base font-semibold text-primary underline underline-offset-4" to="/dua">{language === "hi" ? "दुआ गाइड खोलें" : language === "ur" ? "دعا گائیڈ کھولیں" : "Open the Dua guide"}</Link></p>}
                        </article>
                      );
                    })}
                  </div>

                  {selectedDay.studyPdfUrl && <Button asChild variant="outline" className="min-h-12 text-base">
                    <a href={selectedDay.studyPdfUrl} target="_blank" rel="noopener noreferrer" download>
                      <ExternalLink className="mr-2 h-5 w-5" aria-hidden="true" />{labels.download}
                    </a>
                  </Button>}

                  {selectedDay.teacherName && <p className="text-base"><span className="font-semibold">{legacy.expert}:</span> {selectedDay.teacherName}</p>}

                  {selectedDay.quiz.length > 0 && <section className="space-y-4 rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:p-5" aria-labelledby="quiz-heading">
                    <h3 id="quiz-heading" className="text-xl font-bold">{sectionLabel("quiz", language, legacy)}</h3>
                    {selectedDay.quiz.map((question, questionIndex) => (
                      <fieldset key={`${questionIndex}-${question.question}`} className="space-y-2">
                        <legend className="text-base font-semibold">{questionIndex + 1}. {question.question}</legend>
                        {question.options.map((option, optionIndex) => <label key={option} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border bg-background px-3 py-2 text-base">
                          <input
                            type="radio"
                            name={`quiz-${day}-${questionIndex}`}
                            value={optionIndex}
                            checked={answers[questionIndex] === optionIndex}
                            onChange={() => setAnswers((previous) => { const next = Array.from({ length: selectedDay.quiz.length }, (_, index) => previous[index] ?? -1); next[questionIndex] = optionIndex; return next; })}
                            className="h-5 w-5 accent-primary"
                          />{option}
                        </label>)}
                      </fieldset>
                    ))}
                    <Button type="button" onClick={submitQuiz} disabled={answers.length !== selectedDay.quiz.length || answers.some((answer) => answer < 0)} className="min-h-12 text-base">{labels.submitQuiz}</Button>
                    {quizMessage && <p role="status" className="text-base font-semibold">{quizMessage}</p>}
                    {quizScores[String(day)] !== undefined && <p className="text-sm text-muted-foreground">{legacy.progress}: {quizScores[String(day)]}/{selectedDay.quiz.length}</p>}
                  </section>}

                  <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                    <Button type="button" variant={completed.includes(day) ? "secondary" : "default"} onClick={markCompleted} className="min-h-12 text-base">
                      <CheckCircle2 className="mr-2 h-5 w-5" aria-hidden="true" />{completed.includes(day) ? legacy.completed : labels.completed}
                    </Button>
                    <WhatsAppQuestion day={day} label={questionButton} />
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        <Card className="border-amber-300 bg-amber-50/60 dark:bg-amber-950/20">
          <CardContent className="flex gap-3 p-5">
            <Stethoscope className="mt-0.5 h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-base leading-relaxed">{legacy.contentNotice}</p>
          </CardContent>
        </Card>

        <Dialog open={Boolean(activeVideo)} onOpenChange={(open) => !open && setActiveVideo(null)}>
          <DialogContent className="max-w-3xl p-4 sm:p-6">
            <DialogHeader>
              <DialogTitle>{activeVideo?.sectionTitle}</DialogTitle>
              <DialogDescription>{legacy.videoDescription}</DialogDescription>
            </DialogHeader>
            {activeVideo && <VideoPlayer video={activeVideo} language={language} />}
            {activeVideo?.youtubeId && <Button asChild variant="outline" className="min-h-12 w-full text-base">
              <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(activeVideo.youtubeId)}`} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-2 h-5 w-5" aria-hidden="true" />{legacy.openYoutube}
              </a>
            </Button>}
          </DialogContent>
        </Dialog>

        <Dialog open={showZoya} onOpenChange={setShowZoya}>
          <DialogContent className="max-w-sm p-4 sm:p-6">
            <DialogHeader className="sr-only"><DialogTitle>{legacy.meetZoya}</DialogTitle></DialogHeader>
            <img src={zoyaApprovedImage} alt={legacy.meetZoya} className="h-auto w-full rounded-xl object-contain" />
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
