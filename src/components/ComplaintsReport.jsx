import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { Clock, UserX, Sparkles, Loader2, MessageSquareOff } from 'lucide-react';

// تقرير أسبوعي للشكاوى السريعة اللي بتتسجل بعد التقييم (آخر 7 أيام)
export const COMPLAINT_TYPES = [
  { id: 'delay', label: 'تأخير', icon: Clock },
  { id: 'behavior', label: 'سلوك', icon: UserX },
  { id: 'clean', label: 'نظافة', icon: Sparkles },
];

const typeLabel = (id) => (COMPLAINT_TYPES.find(t => t.id === id)?.label || id || '-');
const fmtDate = (ts) => {
  const ms = ts?.toMillis ? ts.toMillis() : (typeof ts === 'number' ? ts : null);
  if (!ms) return '-';
  try { return new Date(ms).toLocaleString('ar-EG', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) { return '-'; }
};

export default function ComplaintsReport({ isDarkMode }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const card = isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200';
  const sub = isDarkMode ? 'text-slate-400' : 'text-slate-500';

  useEffect(() => {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const q = query(collection(db, 'tareqna_complaints'), where('createdAt', '>=', since), orderBy('createdAt', 'desc'), limit(200));
    const unsub = onSnapshot(q, (snap) => {
      setRows(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, []);

  const countOf = (id) => rows.filter(r => r.type === id).length;

  return (
    <div className="space-y-3 text-right" dir="rtl">
      <div className={`rounded-2xl border p-4 ${card}`}>
        <p className="text-sm font-black flex items-center gap-2"><MessageSquareOff size={16} /> شكاوى آخر ٧ أيام</p>
        <p className={`text-[11px] font-bold mt-1 ${sub}`}>بتتسجل من شاشة التقييم بعد الرحلة، والراكب أو السواق بيختار نوع الشكوى.</p>
        <div className="grid grid-cols-3 gap-2 mt-3">
          {COMPLAINT_TYPES.map(t => (
            <div key={t.id} className="rounded-xl bg-slate-50 dark:bg-slate-800 p-2.5 text-center">
              <p className={`text-[11px] font-black ${sub} flex items-center justify-center gap-1`}><t.icon size={12} /> {t.label}</p>
              <p className="text-xl font-black mt-1">{countOf(t.id)}</p>
            </div>
          ))}
        </div>
        <p className={`text-[11px] font-black mt-3 ${sub}`}>الإجمالي: {rows.length} شكوى</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-6"><Loader2 className="animate-spin text-emerald-500" size={22} /></div>
      ) : rows.length === 0 ? (
        <div className={`rounded-2xl border p-6 text-center text-xs font-bold ${card} ${sub}`}>مفيش شكاوى في آخر ٧ أيام.</div>
      ) : (
        <div className="space-y-2">
          {rows.map(r => (
            <div key={r.id} className={`rounded-2xl border p-3 ${card}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black px-2.5 py-1 rounded-full bg-rose-50 text-rose-700">{typeLabel(r.type)}</span>
                <span className={`text-[11px] font-bold ${sub}`}>{fmtDate(r.createdAt)}</span>
              </div>
              <p className="text-xs font-bold mt-2 truncate">{r.tripRoute || 'مشوار غير محدد'}</p>
              <p className={`text-[11px] font-bold mt-1 ${sub}`}>
                من: {r.fromName || 'مستخدم'} · على: {r.againstName || 'مستخدم'} · {r.isDriver ? 'السواق بيشتكي' : 'الراكب بيشتكي'}
                {Number(r.stars) > 0 ? ` · تقييم ${r.stars} نجوم` : ''}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
