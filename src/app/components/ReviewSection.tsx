import { useState } from 'react';
import { Link } from 'react-router';
import { Star } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { Course } from '../data/mockData';
import '../styles/premium.css';

const SCORES = [1, 2, 3, 4, 5];
const SCORE_NAMES = ['Yomon', "Qoniqarsiz", "O'rtacha", 'Yaxshi', "A'lo"];

function Stars({ value, className = 'h-4 w-4' }: { value: number; className?: string }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={`5 dan ${value} ball`}>
      {SCORES.map((s) => (
        <Star key={s} className={`${className} ${s <= Math.round(value) ? 'fill-[#F4B942] text-[#F4B942]' : 'text-[#B4C0D8]'}`} />
      ))}
    </span>
  );
}

export function ReviewSection({ course }: { course: Course }) {
  const { user } = useAuth();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [reviews, setReviews] = useState(course.reviews);

  const shown = hoverRating || rating;
  const average = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : course.rating;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!rating) {
      toast.error('Avval yulduzlardan birini tanlang');
      return;
    }
    if (!comment.trim()) {
      toast.error('Sharh matnini yozing');
      return;
    }
    setReviews([
      { id: Date.now().toString(), userId: user.id, userName: user.name, rating, comment: comment.trim(), date: new Date().toISOString().split('T')[0] },
      ...reviews,
    ]);
    setRating(0);
    setComment('');
    toast.success("Sharhingiz qo'shildi");
  };

  return (
    <section className="premium overflow-hidden rounded-2xl border border-[#DAE2F0]" aria-labelledby="reviews-title">
      <div className="grid md:grid-cols-[280px_1fr]">
        <div className="bg-[#14235C] p-6 text-white md:p-8">
          <h2 id="reviews-title" className="text-xl font-bold">Sharhlar</h2>
          <p className="mt-5 text-6xl font-extrabold tracking-tight">{average.toFixed(1)}</p>
          <div className="mt-3"><Stars value={average} className="h-5 w-5" /></div>
          <p className="mt-2 text-[#C9D5F2]">{reviews.length} ta sharh</p>
          <div className="mt-6 space-y-2">
            {[...SCORES].reverse().map((score) => {
              const count = reviews.filter((r) => r.rating === score).length;
              return (
                <div key={score} className="flex items-center gap-3 text-sm">
                  <span className="w-3">{score}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#2443A8]">
                    <div className="h-full bg-[#F4B942]" style={{ width: `${reviews.length ? (count / reviews.length) * 100 : 0}%` }} />
                  </div>
                  <span className="w-6 text-right text-[#C9D5F2]">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white p-6 md:p-8">
          {user ? (
            <form onSubmit={handleSubmit} className="border-b border-[#DAE2F0] pb-8">
              <fieldset>
                <legend className="font-bold">Kursni baholang</legend>
                <div className="mt-1 flex flex-wrap items-center gap-x-3" onMouseLeave={() => setHoverRating(0)}>
                  <div className="-ml-1.5 flex">
                    {SCORES.map((score) => (
                      <label key={score} onMouseEnter={() => setHoverRating(score)} className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-[#17A3A0]">
                        <input type="radio" name="rating" value={score} checked={rating === score} onChange={() => setRating(score)} aria-label={`${score} ball, ${SCORE_NAMES[score - 1]}`} className="absolute inset-0 cursor-pointer opacity-0" />
                        <Star className={`h-8 w-8 ${score <= shown ? 'fill-[#F4B942] text-[#F4B942]' : 'text-[#8C99B8]'}`} />
                      </label>
                    ))}
                  </div>
                  <span className="text-[#56617F]" aria-hidden="true">{shown ? SCORE_NAMES[shown - 1] : ''}</span>
                </div>
              </fieldset>
              <label htmlFor="review-comment" className="mb-1.5 mt-4 block font-bold">Fikringiz</label>
              <textarea id="review-comment" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Kursda nima yoqdi, nimani yaxshilash kerak?" className="w-full rounded-lg border border-[#8C99B8] bg-white px-4 py-3 text-base placeholder:text-[#6B7591] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#17A3A0]" />
              <button type="submit" className="mt-3 h-12 rounded-lg bg-[#2443A8] px-6 font-semibold text-white transition-colors hover:bg-[#14235C]">Sharh qo'shish</button>
            </form>
          ) : (
            <p className="border-b border-[#DAE2F0] pb-6 text-[#56617F]">
              Sharh yozish uchun <Link to="/login" className="font-semibold text-[#2443A8] underline underline-offset-4">hisobingizga kiring</Link>.
            </p>
          )}

          {reviews.length ? (
            <ul className="divide-y divide-[#DAE2F0]">
              {reviews.map((review) => (
                <li key={review.id} className="py-6 last:pb-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-bold">{review.userName}</span>
                    <Stars value={review.rating} />
                    <time dateTime={review.date} className="text-sm text-[#56617F]">{review.date}</time>
                  </div>
                  <p className="mt-2 break-words leading-relaxed">{review.comment}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="pt-8 text-[#56617F]">Hali sharh yo'q. Birinchi bo'lib fikr bildiring.</p>
          )}
        </div>
      </div>
    </section>
  );
}
