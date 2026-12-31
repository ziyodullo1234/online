import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Check, X } from 'lucide-react';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';
import { Header } from '../components/Header';
import { MessagePage } from '../components/MessagePage';
import { useAuth } from '../context/AuthContext';
import { Course, mockCourses } from '../data/mockData';
import '../styles/premium.css';

const PASS_SCORE = 70;
const primary = 'flex h-12 items-center justify-center rounded-lg bg-[#2443A8] px-7 font-semibold text-white transition-colors hover:bg-[#14235C] disabled:bg-[#DAE2F0] disabled:text-[#56617F]';
const secondary = 'flex h-12 items-center justify-center rounded-lg border border-[#8C99B8] bg-white px-7 font-semibold transition-colors hover:border-[#2443A8] hover:text-[#2443A8] disabled:invisible';

// mockData.ts da kursga lessons qo'shilsa, testlar shu shaklda o'qiladi
interface Question { id: string; questionUz: string; optionsUz: string[]; correctAnswer: number }
interface Lesson { id: string; titleUz: string; test?: { questions: Question[] } }
type CourseWithLessons = Course & { lessons?: Lesson[] };

export function TestPage() {
  const { courseId, lessonId } = useParams<{ courseId: string; lessonId: string }>();
  const { user, updateProgress } = useAuth();
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [showResults, setShowResults] = useState(false);

  const course: CourseWithLessons | undefined = mockCourses.find((c) => c.id === courseId);
  const lesson = course?.lessons?.find((l) => l.id === lessonId);
  const questions = lesson?.test?.questions;

  if (!course || !lesson || !questions?.length) {
    return <MessagePage title="Test topilmadi" text="Bu dars uchun test hali qo'shilmagan yoki havola eskirgan." to="/courses" action="Kurslarni ko'rish" />;
  }

  const correctCount = questions.filter((q, i) => answers[i] === q.correctAnswer).length;
  const score = Math.round((correctCount / questions.length) * 100);
  const passed = score >= PASS_SCORE;
  const isLast = current === questions.length - 1;

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLast) {
      setCurrent(current + 1);
      return;
    }
    if (user) updateProgress(course.id, lesson.id, score);
    setShowResults(true);
    window.scrollTo(0, 0);
    if (passed) {
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 }, colors: ['#2443A8', '#17A3A0', '#F4B942'], disableForReducedMotion: true });
      toast.success("Testdan o'tdingiz");
    }
  };

  const restart = () => {
    setAnswers({});
    setCurrent(0);
    setShowResults(false);
  };

  if (showResults) {
    return (
      <div className="premium min-h-screen">
        <Header />
        <section className={passed ? 'bg-[#14235C] text-white' : 'bg-[#FCE5B2]'}>
          <div className="mx-auto flex max-w-3xl flex-col gap-6 px-5 py-14 sm:flex-row sm:items-center sm:gap-10">
            <p className="text-7xl font-extrabold tracking-[-0.04em] sm:text-8xl">{score}%</p>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">{passed ? "Testdan o'tdingiz" : "Bu safar o'tolmadingiz"}</h1>
              <p className="mt-2 text-lg">
                {questions.length} ta savoldan {correctCount} tasiga to'g'ri javob berdingiz.
                {!passed && ` O'tish uchun ${PASS_SCORE}% kerak.`}
              </p>
            </div>
          </div>
        </section>

        <main className="mx-auto max-w-3xl px-5 py-10">
          <h2 className="text-2xl font-bold">Javoblaringiz</h2>
          <ol className="mt-3 divide-y divide-[#DAE2F0]">
            {questions.map((q, i) => {
              const correct = answers[i] === q.correctAnswer;
              return (
                <li key={q.id} className="flex gap-4 py-5">
                  <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${correct ? 'bg-[#C5EBE8] text-[#0B5F5D]' : 'bg-[#FBD9D5] text-[#B02A22]'}`}>
                    {correct ? <Check className="h-4 w-4" strokeWidth={3} aria-label="To'g'ri" /> : <X className="h-4 w-4" strokeWidth={3} aria-label="Noto'g'ri" />}
                  </span>
                  <div>
                    <p className="text-lg font-semibold">{i + 1}. {q.questionUz}</p>
                    <p className="mt-1 text-[#56617F]">Sizning javobingiz: {q.optionsUz[answers[i]]}</p>
                    {!correct && <p className="mt-1 font-semibold text-[#0B7673]">To'g'ri javob: {q.optionsUz[q.correctAnswer]}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {!passed && <button type="button" onClick={restart} className={primary}>Qayta topshirish</button>}
            <Link to={`/course/${course.id}`} className={passed ? primary : secondary}>Kursga qaytish</Link>
          </div>
        </main>
      </div>
    );
  }

  const question = questions[current];

  return (
    <div className="premium min-h-screen">
      <Header />
      <main className="mx-auto max-w-3xl px-5 py-10 md:py-16">
        <div className="flex justify-between gap-4 text-[#56617F]">
          <span>{lesson.titleUz}</span>
          <span className="shrink-0">{current + 1} / {questions.length}</span>
        </div>
        <div className="mt-3 flex gap-1.5" role="progressbar" aria-label="Test jarayoni" aria-valuemin={1} aria-valuemax={questions.length} aria-valuenow={current + 1}>
          {questions.map((q, i) => (
            <span key={q.id} className={`h-2 flex-1 rounded-full ${i < current ? 'bg-[#2443A8]' : i === current ? 'bg-[#F4B942]' : 'bg-[#DAE2F0]'}`} />
          ))}
        </div>

        <form onSubmit={handleNext}>
          <fieldset key={question.id} className="mt-10">
            <legend className="text-3xl font-extrabold leading-tight tracking-tight md:text-4xl">{question.questionUz}</legend>
            <div className="mt-7 space-y-3">
              {question.optionsUz.map((option, i) => {
                const selected = answers[current] === i;
                return (
                  <label key={i} className={`flex min-h-16 cursor-pointer items-center gap-4 rounded-xl border-2 px-5 py-3 text-lg transition-colors ${selected ? 'border-[#2443A8] bg-[#E3EAF6] font-semibold' : 'border-[#DAE2F0] bg-white hover:border-[#8C99B8]'}`}>
                    <input type="radio" name="answer" checked={selected} onChange={() => setAnswers({ ...answers, [current]: i })} className="h-5 w-5 shrink-0 accent-[#2443A8]" />
                    {option}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div className="mt-8 flex justify-between gap-3">
            <button type="button" onClick={() => setCurrent(current - 1)} disabled={current === 0} className={secondary}>Orqaga</button>
            <button type="submit" disabled={answers[current] === undefined} className={primary}>{isLast ? 'Yakunlash' : 'Keyingi'}</button>
          </div>
        </form>
      </main>
    </div>
  );
}
