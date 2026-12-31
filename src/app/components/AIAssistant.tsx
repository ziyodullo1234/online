import { useEffect, useRef, useState } from 'react';
import { Send, X } from 'lucide-react';
import '../styles/premium.css';

interface AIAssistantProps { courseTitle: string; lessonTitle: string; onClose: () => void }
interface Message { id: number; text: string; isBot: boolean }

const mockResponses = [
  "Bu savol uchun quyidagicha tushuntirishim mumkin: darsda ko'rsatilgan usullarni amalda qo'llashingiz muhim.",
  "Yaxshi savol! Ushbu mavzuni yanada chuqurroq o'rganish uchun amaliy mashqlar qilishingizni maslahat beraman.",
  "Tushuntirib beraman: bu tushuncha asosiy bo'lib, keyingi darslar uchun muhim asos hisoblanadi.",
  "Bu mavzuni to'liq tushunish uchun video darsni qaytadan ko'rishingizni tavsiya qilaman.",
  "Men yordam berishga tayyorman! Bu mavzu bo'yicha qo'shimcha misollar kerakmi?",
];

export function AIAssistant({ courseTitle, lessonTitle, onClose }: AIAssistantProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const [input, setInput] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { id: 0, isBot: true, text: `Salom! "${lessonTitle}" darsi bo'yicha savolingizni yozing.` },
  ]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => window.clearTimeout(timerRef.current);
  }, []);

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [messages, waiting]);

  const addMessage = (text: string, isBot: boolean) => setMessages((prev) => [...prev, { id: prev.length, text, isBot }]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || waiting) return;
    addMessage(text, false);
    setInput('');
    setWaiting(true);
    timerRef.current = window.setTimeout(() => {
      addMessage(mockResponses[Math.floor(Math.random() * mockResponses.length)], true);
      setWaiting(false);
    }, 1000);
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      aria-labelledby="assistant-title"
      className="premium course-dialog h-[min(640px,90dvh)] w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-2xl"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-start justify-between gap-4 bg-[#14235C] py-4 pl-6 pr-3 text-white">
          <div className="min-w-0">
            <h2 id="assistant-title" className="text-xl font-bold">AI yordamchi</h2>
            <p className="truncate text-[#C9D5F2]">{courseTitle}</p>
          </div>
          <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Yopish" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-[#2443A8]">
            <X className="h-5 w-5" />
          </button>
        </header>
        <p className="bg-[#FCE5B2] px-6 py-2 text-sm">Demo rejim: javoblar tayyor matnlardan tanlanadi.</p>

        <div className="flex-1 space-y-3 overflow-y-auto bg-[#F4F7FB] p-5" role="log" aria-live="polite">
          {messages.map((m) => (
            <p key={m.id} className={`w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 leading-relaxed ${m.isBot ? 'rounded-bl-sm bg-white' : 'ml-auto rounded-br-sm bg-[#2443A8] text-white'}`}>
              {m.text}
            </p>
          ))}
          {waiting && <p className="w-fit rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-[#56617F]">Yozmoqda...</p>}
          <div ref={endRef} />
        </div>

        <form onSubmit={handleSend} className="flex gap-2 border-t border-[#DAE2F0] bg-white p-4">
          <input autoFocus value={input} onChange={(e) => setInput(e.target.value)} aria-label="Savolingiz" placeholder="Savolingizni yozing" className="h-12 min-w-0 flex-1 rounded-lg border border-[#8C99B8] bg-white px-4 text-base placeholder:text-[#6B7591]" />
          <button type="submit" disabled={!input.trim() || waiting} aria-label="Yuborish" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#2443A8] text-white transition-colors hover:bg-[#14235C] disabled:bg-[#B4C0D8]">
            <Send className="h-5 w-5" />
          </button>
        </form>
      </div>
    </dialog>
  );
}
