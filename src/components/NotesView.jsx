import React from "react";
import { BookOpen, History, Download } from "lucide-react";

const NotesView = ({
  notesFilter,
  setNotesFilter,
  courseTopics,
  allQuestions,
  topicLabel,
  filteredTests,
}) => {
  const filteredNotes = allQuestions
    .filter((q) => q.comments)
    .filter((q) => !notesFilter.topic || q.topic === notesFilter.topic)
    .filter((q) => !notesFilter.subTopic || q.subTopic === notesFilter.subTopic);
  const reviewQuestions = allQuestions
    .filter((q) => q.isReview)
    .filter((q) => !notesFilter.topic || q.topic === notesFilter.topic)
    .filter((q) => !notesFilter.subTopic || q.subTopic === notesFilter.subTopic);

  const topicMetaById = new Map(
    courseTopics.map((topic) => [
      topic.id,
      { week: topic.week, name: `שבוע ${topic.week}: ${topic.name}` },
    ]),
  );
  const reviewByTopic = reviewQuestions.reduce((acc, question) => {
    const key = question.topic || "unknown";
    if (!acc[key]) {
      const meta = topicMetaById.get(key);
      acc[key] = {
        topicId: key,
        topicName: meta?.name || topicLabel(question.courseId, key),
        week: meta?.week ?? 999,
        items: [],
      };
    }
    acc[key].items.push(question);
    return acc;
  }, {});
  const groupedReviewTopics = Object.values(reviewByTopic)
    .map((group) => ({
      ...group,
      items: [...group.items].sort((a, b) => {
        const yearDelta = Number(b.year || 0) - Number(a.year || 0);
        if (yearDelta !== 0) return yearDelta;
        return String(a.question || "").localeCompare(String(b.question || ""), "he");
      }),
    }))
    .sort((a, b) => a.week - b.week || a.topicName.localeCompare(b.topicName, "he"));

  const exportNotesByTopic = () => {
    if (!notesFilter.topic) {
      alert("כדי לייצא הערות לפי נושא יש לבחור נושא.");
      return;
    }
    if (!filteredNotes.length) {
      alert("אין הערות לייצוא עבור הסינון הנוכחי.");
      return;
    }
    const topicName =
      courseTopics.find((t) => t.id === notesFilter.topic)?.name ||
      notesFilter.topic;
    const safeTopic = topicName
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "");

    const rows = [
      [
        "year",
        "semester",
        "session",
        "question",
        "topic",
        "subTopic",
        "score",
        "total",
        "important",
        "difficult",
        "review",
        "comments",
      ],
      ...filteredNotes.map((q) => [
        q.year,
        q.semester,
        q.session,
        q.question,
        topicLabel(q.courseId, q.topic),
        q.subTopic || "",
        q.score,
        q.total,
        q.isImportant ? "yes" : "no",
        q.isDifficult ? "yes" : "no",
        q.isReview ? "yes" : "no",
        (q.comments || "").replace(/\"/g, '\"\"'),
      ]),
    ];

    const csv = rows
      .map((row) => row.map((value) => `"${value ?? ""}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `studypulse_notes_${safeTopic || "topic"}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="soft-card bg-white rounded-3xl border border-slate-200 p-6">
        <h3 className="text-sm font-bold text-slate-500 mb-4 flex items-center gap-2 uppercase tracking-wider">
          <History className="w-4 h-4 text-rose-500" /> סעיפים לחזרה לפי נושא
        </h3>
        {groupedReviewTopics.length === 0 ? (
          <div className="text-sm text-slate-400">
            אין כרגע סעיפים מסומנים כ"לחזור".
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {groupedReviewTopics.map((group) => (
              <div
                key={group.topicId}
                className="rounded-xl border border-rose-100 bg-rose-50/40 p-3"
              >
                <div className="text-sm font-black text-rose-800 mb-2">
                  {group.topicName} ({group.items.length})
                </div>
                <div className="space-y-2">
                  {group.items.map((q) => (
                    <div
                      key={q.id}
                      className="text-sm rounded-lg bg-white border border-rose-100 px-3 py-2"
                    >
                      <div className="text-xs text-slate-500">
                        {q.year} {q.semester}/{q.session} • שאלה {q.question} •{" "}
                        {q.score}/{q.total}
                        {q.subTopic ? ` • ${q.subTopic}` : ""}
                      </div>
                      {q.comments ? (
                        <div className="text-slate-700 mt-0.5">{q.comments}</div>
                      ) : (
                        <div className="text-slate-400 mt-0.5">ללא הערה</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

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
          <button
            onClick={exportNotesByTopic}
            className="px-3 py-2 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 inline-flex items-center gap-2"
            title="מייצא CSV לפי הנושא/תת-נושא שנבחרו"
          >
            <Download className="w-4 h-4" />
            ייצוא הערות לפי נושא
          </button>
        </div>
        <div className="space-y-2 max-h-80 overflow-y-auto pr-2">
          {filteredNotes.map((q) => (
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
          {filteredNotes.length === 0 && (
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
