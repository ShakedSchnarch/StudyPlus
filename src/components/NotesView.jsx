import React from "react";
import { BookOpen, History } from "lucide-react";

const NotesView = ({
  notesFilter,
  setNotesFilter,
  courseTopics,
  allQuestions,
  topicLabel,
  filteredTests,
}) => {
  return (
    <div className="space-y-6">
      <div className="soft-card bg-white rounded-3xl border border-slate-200 p-6">
        <h3 className="text-sm font-bold text-slate-500 mb-4 flex items-center gap-2 uppercase tracking-wider">
          <BookOpen className="w-4 h-4 text-indigo-500" /> הערות לפי נושא
        </h3>
        <div className="flex flex-wrap gap-3 mb-4 text-sm">
          <select
            value={notesFilter.topic}
            onChange={(e) =>
              setNotesFilter((f) => ({
                ...f,
                topic: e.target.value,
                subTopic: "",
              }))
            }
            className="p-2 bg-white border border-slate-200 rounded-xl"
          >
            <option value="">כל הנושאים</option>
            {courseTopics.map((t) => (
              <option
                key={t.id}
                value={t.id}
              >{`שבוע ${t.week}: ${t.name}`}</option>
            ))}
          </select>
          <select
            value={notesFilter.subTopic}
            onChange={(e) =>
              setNotesFilter((f) => ({ ...f, subTopic: e.target.value }))
            }
            className="p-2 bg-white border border-slate-200 rounded-xl"
          >
            <option value="">כל התתי-נושאים</option>
            {(
              courseTopics.find((t) => t.id === notesFilter.topic)?.sub || []
            ).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2 max-h-80 overflow-y-auto pr-2">
          {allQuestions
            .filter((q) => q.comments)
            .filter((q) => !notesFilter.topic || q.topic === notesFilter.topic)
            .filter(
              (q) =>
                !notesFilter.subTopic || q.subTopic === notesFilter.subTopic,
            )
            .map((q) => (
              <div
                key={q.id}
                className="p-3 bg-slate-50 rounded-xl border border-slate-100"
              >
                <div className="text-xs text-slate-400">
                  {q.year} {q.session} • {topicLabel(q.courseId, q.topic)}{" "}
                  {q.subTopic ? `› ${q.subTopic}` : ""}
                </div>
                <div className="text-sm font-bold text-slate-700">
                  שאלה {q.question}
                </div>
                <div className="text-sm text-slate-700">{q.comments}</div>
              </div>
            ))}
          {allQuestions
            .filter((q) => q.comments)
            .filter((q) => !notesFilter.topic || q.topic === notesFilter.topic)
            .filter(
              (q) =>
                !notesFilter.subTopic || q.subTopic === notesFilter.subTopic,
            ).length === 0 && (
            <div className="text-sm text-slate-400">אין הערות שמורות.</div>
          )}
        </div>
      </div>

      <div className="soft-card bg-white rounded-3xl border border-slate-200 p-6">
        <h3 className="text-sm font-bold text-slate-500 mb-4 flex items-center gap-2 uppercase tracking-wider">
          <History className="w-4 h-4 text-indigo-500" /> כל המבחנים שבוצעו
          (קורס נוכחי)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 border border-slate-200 text-[10px] text-slate-500 uppercase tracking-widest">
                <th className="p-2">שנה</th>
                <th className="p-2">סמסטר</th>
                <th className="p-2">מועד</th>
                <th className="p-2">#שאלות</th>
                <th className="p-2">ציון ממוצע</th>
              </tr>
            </thead>
            <tbody>
              {filteredTests.map((t) => {
                const scored = t.questions.reduce(
                  (a, c) => a + Number(c.score || 0),
                  0,
                );
                const possible = t.questions.reduce(
                  (a, c) => a + Number(c.total || 0),
                  0,
                );
                const avg = possible
                  ? Math.round((scored / possible) * 100)
                  : 0;
                return (
                  <tr key={t.id} className="border-b border-slate-100">
                    <td className="p-2 text-sm font-bold text-slate-700">
                      {t.year}
                    </td>
                    <td className="p-2 text-sm">{t.semester}</td>
                    <td className="p-2 text-sm">{t.session}</td>
                    <td className="p-2 text-sm">{t.questions.length}</td>
                    <td className="p-2 text-sm">{avg}%</td>
                  </tr>
                );
              })}
              {filteredTests.length === 0 && (
                <tr>
                  <td colSpan="5" className="p-4 text-center text-slate-400">
                    אין מבחנים עדיין.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default NotesView;
