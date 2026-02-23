import React from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { LETTERS } from "../utils/helpers";

const LogView = ({
  isAdding,
  setIsAdding,
  newTest,
  setNewTest,
  updateQuestion,
  removeQuestionRow,
  addQuestionRow,
  addNewQuestionRow,
  handleAddTest,
  fillMissingTotals,
  clearCurrentDraft,
  draftSavedAt,
  courseTopics,
  topicLabel,
  tests,
  filteredTests,
  editingTestId,
  startEdit,
  cancelEdit,
  saveEdit,
  editBuffer,
  updateEditMeta,
  updateEditQuestion,
  addEditQuestion,
  addEditNewQuestion,
  deleteTest,
  moveTest,
}) => {
  const completedQuestions = newTest.questions.filter(
    (q) => q.question && q.score !== "" && q.total !== "",
  ).length;
  const completionRate = newTest.questions.length
    ? Math.round((completedQuestions / newTest.questions.length) * 100)
    : 0;
  const draftSavedLabel = draftSavedAt
    ? new Intl.DateTimeFormat("he-IL", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }).format(new Date(draftSavedAt))
    : null;

  return (
    <div className="space-y-6">
      <div className="bg-white soft-card rounded-3xl border border-slate-200 overflow-hidden">
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="w-full px-8 py-5 flex justify-between items-center hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="bg-indigo-100 p-2 rounded-lg">
              <Plus className="w-5 h-5 text-indigo-600" />
            </div>
            <span className="font-bold text-lg text-slate-800">
              תיעוד מבחן חדש (כולל כל השאלות)
            </span>
          </div>
          <span className="text-slate-400">
            {isAdding ? "הסתר" : "פתח"} טופס
          </span>
        </button>

        {isAdding && (
          <div className="p-8 border-t bg-slate-50/50 space-y-6">
            <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-black text-indigo-900">
                    טיוטה נשמרת אוטומטית בזמן הקלדה
                  </div>
                  <div className="text-xs text-indigo-700">
                    {draftSavedLabel
                      ? `עודכן לאחרונה ב-${draftSavedLabel}`
                      : "התחל/י למלא סעיפים והמערכת תשמור אוטומטית"}
                  </div>
                </div>
                <div className="text-sm font-bold text-indigo-900">
                  {completedQuestions}/{newTest.questions.length} סעיפים מלאים
                </div>
              </div>
              <div className="w-full h-2 bg-indigo-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-500 transition-all"
                  style={{ width: `${completionRate}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                  שנה
                </label>
                <input
                  type="text"
                  value={newTest.year}
                  onChange={(e) =>
                    setNewTest({ ...newTest, year: e.target.value })
                  }
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-200 outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                  סמסטר
                </label>
                <select
                  value={newTest.semester}
                  onChange={(e) =>
                    setNewTest({ ...newTest, semester: e.target.value })
                  }
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-200 outline-none"
                >
                  <option value="א">א׳</option>
                  <option value="ב">ב׳</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                  מועד
                </label>
                <select
                  value={newTest.session}
                  onChange={(e) =>
                    setNewTest({ ...newTest, session: e.target.value })
                  }
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-200 outline-none"
                >
                  <option value="א">א׳</option>
                  <option value="ב">ב׳</option>
                  <option value="ג">ג׳</option>
                </select>
              </div>
            </div>

            <div className="space-y-4">
              {newTest.questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm"
                >
                  <div className="flex justify-between items-center mb-3">
                    <div className="text-sm font-bold text-slate-600">
                      שאלה #{idx + 1}
                    </div>
                    {newTest.questions.length > 1 && (
                      <button
                        onClick={() => removeQuestionRow(q.id)}
                        className="text-rose-400 hover:text-rose-600 text-xs flex items-center gap-1"
                      >
                        <Trash2 className="w-4 h-4" /> הסר
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        סימון השאלה
                      </label>
                      <div className="flex gap-2">
                        <select
                          value={q.num || "1"}
                          onChange={(e) =>
                            updateQuestion(q.id, {
                              num: e.target.value,
                              question: `${e.target.value}${q.letter || ""}`,
                            })
                          }
                          className="w-full p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-200 outline-none"
                        >
                          {Array.from({ length: 15 }, (_, i) => `${i + 1}`).map(
                            (n) => (
                              <option key={n} value={n}>
                                {n}
                              </option>
                            ),
                          )}
                        </select>
                        <select
                          value={q.letter || "א"}
                          onChange={(e) =>
                            updateQuestion(q.id, {
                              letter: e.target.value,
                              question: `${q.num || ""}${e.target.value}`,
                            })
                          }
                          className="w-full p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-200 outline-none"
                        >
                          {LETTERS.map((l) => (
                            <option key={l} value={l}>
                              {l}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        התצוגה תהיה: {q.question || ""}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        נושא
                      </label>
                      <select
                        value={q.topic}
                        onChange={(e) =>
                          updateQuestion(q.id, {
                            topic: e.target.value,
                            subTopic: "",
                          })
                        }
                        className="w-full p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-200 outline-none"
                      >
                        {courseTopics.map((t) => (
                          <option
                            key={t.id}
                            value={t.id}
                          >{`שבוע ${t.week}: ${t.name}`}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        תת-נושא (אופציונלי)
                      </label>
                      <select
                        value={q.subTopic || ""}
                        onChange={(e) =>
                          updateQuestion(q.id, { subTopic: e.target.value })
                        }
                        className="w-full p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-200 outline-none"
                      >
                        <option value="">—</option>
                        {(
                          courseTopics.find((t) => t.id === q.topic)?.sub || []
                        ).map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        ציון (קיבלתי / סה"כ)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min="0"
                          value={q.score}
                          onChange={(e) =>
                            updateQuestion(q.id, { score: e.target.value })
                          }
                          placeholder="0"
                          className="w-full p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-200 outline-none"
                        />
                        <input
                          type="number"
                          min="1"
                          value={q.total}
                          onChange={(e) =>
                            updateQuestion(q.id, { total: e.target.value })
                          }
                          className="w-full p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-200 outline-none"
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        הערה קצרה
                      </label>
                      <input
                        type="text"
                        value={q.comments}
                        onChange={(e) =>
                          updateQuestion(q.id, { comments: e.target.value })
                        }
                        placeholder="מה היה חסר או נקודת זהב"
                        className="w-full p-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-200 outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex gap-4 mt-3 text-sm">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={q.isImportant}
                        onChange={(e) =>
                          updateQuestion(q.id, {
                            isImportant: e.target.checked,
                          })
                        }
                        className="w-4 h-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="font-bold text-slate-600">חשובה</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={q.isDifficult}
                        onChange={(e) =>
                          updateQuestion(q.id, {
                            isDifficult: e.target.checked,
                          })
                        }
                        className="w-4 h-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="font-bold text-slate-600">קשה</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={q.isReview || false}
                        onChange={(e) =>
                          updateQuestion(q.id, {
                            isReview: e.target.checked,
                          })
                        }
                        className="w-4 h-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="font-bold text-slate-600">לחזור</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={addQuestionRow}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-sm font-bold hover:bg-slate-200 flex items-center gap-2 soft-card"
              >
                <Plus className="w-4 h-4" /> הוסף סעיף
              </button>
              <button
                onClick={addNewQuestionRow}
                className="px-4 py-2 bg-white text-slate-700 rounded-xl text-sm font-bold border border-slate-200 hover:bg-slate-50 flex items-center gap-2 soft-card"
              >
                <Plus className="w-4 h-4" /> שאלה חדשה
              </button>
              <button
                onClick={() => fillMissingTotals(5)}
                className="px-4 py-2 bg-amber-50 text-amber-700 rounded-xl text-sm font-bold border border-amber-200 hover:bg-amber-100"
              >
                מלא חסרים ל‑5 נק׳
              </button>
              <button
                onClick={clearCurrentDraft}
                className="px-4 py-2 bg-rose-50 text-rose-700 rounded-xl text-sm font-bold border border-rose-200 hover:bg-rose-100"
              >
                נקה טיוטה
              </button>
              <button
                onClick={handleAddTest}
                disabled={completedQuestions === 0}
                className={`px-5 py-2 text-white font-black rounded-2xl transition-all flex items-center gap-2 shadow-lg shadow-indigo-100 soft-card ${
                  completedQuestions === 0
                    ? "bg-indigo-300 cursor-not-allowed"
                    : "bg-indigo-600 hover:bg-indigo-700"
                }`}
              >
                <Save className="w-4 h-4" /> שמור מבחן שלם
              </button>
              <div className="text-xs text-slate-500 mr-auto">
                ניתן לרענן עמוד בכל שלב, הטופס נשמר אוטומטית
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white soft-card rounded-3xl border border-slate-200 overflow-hidden">
        {tests.length === 0 ? (
          <div className="p-16 text-center text-slate-400 italic">
            עוד לא הוזנו מבחנים. הזינו מבחן מלא אחרי פתרון.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTests.map((test, idx) => {
              const isEditing = editingTestId === test.id;
              const data = isEditing ? editBuffer : test;
              return (
                <div key={test.id} className="p-6 space-y-3">
                  <div className="flex justify-between items-start gap-4 flex-wrap">
                    <div className="flex-1 min-w-[240px]">
                      {isEditing ? (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                              שנה
                            </label>
                            <input
                              type="text"
                              value={data.year}
                              onChange={(e) =>
                                updateEditMeta({ year: e.target.value })
                              }
                              className="w-full p-2 bg-white border border-slate-200 rounded-xl text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                              סמסטר
                            </label>
                            <select
                              value={data.semester}
                              onChange={(e) =>
                                updateEditMeta({ semester: e.target.value })
                              }
                              className="w-full p-2 bg-white border border-slate-200 rounded-xl text-sm"
                            >
                              <option value="א">א</option>
                              <option value="ב">ב</option>
                              <option value="קיץ">קיץ</option>
                            </select>
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                              מועד
                            </label>
                            <select
                              value={data.session}
                              onChange={(e) =>
                                updateEditMeta({ session: e.target.value })
                              }
                              className="w-full p-2 bg-white border border-slate-200 rounded-xl text-sm"
                            >
                              <option value="א">א</option>
                              <option value="ב">ב</option>
                              <option value="מיוחד">מיוחד</option>
                            </select>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="text-lg font-bold text-slate-800">
                            שנה {test.year} | סמסטר {test.semester} | מועד{" "}
                            {test.session}
                          </div>
                          <div className="text-xs text-slate-500">
                            {test.questions.length} שאלות
                          </div>
                        </>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {!isEditing && (
                        <>
                          <button
                            onClick={() => moveTest(test.id, "up")}
                            disabled={idx === 0}
                            className={`text-sm font-bold px-3 py-1.5 rounded-xl border ${idx === 0 ? "text-slate-300 bg-slate-50 border-slate-100 cursor-not-allowed" : "text-slate-600 bg-white border-slate-200 hover:bg-slate-50"}`}
                          >
                            למעלה
                          </button>
                          <button
                            onClick={() => moveTest(test.id, "down")}
                            disabled={idx === filteredTests.length - 1}
                            className={`text-sm font-bold px-3 py-1.5 rounded-xl border ${idx === filteredTests.length - 1 ? "text-slate-300 bg-slate-50 border-slate-100 cursor-not-allowed" : "text-slate-600 bg-white border-slate-200 hover:bg-slate-50"}`}
                          >
                            למטה
                          </button>
                          <button
                            onClick={() => startEdit(test)}
                            className="text-sm font-bold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-xl hover:bg-indigo-100"
                          >
                            עריכה
                          </button>
                        </>
                      )}
                      {isEditing && (
                        <>
                          <button
                            onClick={saveEdit}
                            className="text-sm font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl hover:bg-emerald-100"
                          >
                            שמור
                          </button>
                          <button
                            onClick={cancelEdit}
                            className="text-sm font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl hover:bg-slate-200"
                          >
                            בטל
                          </button>
                          <button
                            onClick={addEditQuestion}
                            className="text-sm font-bold text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl hover:bg-slate-100"
                          >
                            הוסף סעיף
                          </button>
                          <button
                            onClick={addEditNewQuestion}
                            className="text-sm font-bold text-slate-700 bg-white border border-slate-200 px-3 py-1.5 rounded-xl hover:bg-slate-50"
                          >
                            שאלה חדשה
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => deleteTest(test.id)}
                        className="text-slate-300 hover:text-rose-500 transition-colors"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-right border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border border-slate-200 text-[10px] text-slate-500 uppercase tracking-widest">
                          <th className="p-2">שאלה</th>
                          <th className="p-2">נושא</th>
                          <th className="p-2">תת-נושא</th>
                          <th className="p-2">ציון</th>
                          <th className="p-2">חשובה</th>
                          <th className="p-2">קשה</th>
                          <th className="p-2">לחזור</th>
                          <th className="p-2">הערה</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data?.questions.map((q, i) => (
                          <tr
                            key={q.id}
                            className={
                              q.isReview
                                ? "bg-rose-50"
                                : i % 2 === 0
                                  ? "bg-white"
                                  : "bg-slate-50"
                            }
                          >
                            <td className="p-2 font-bold text-indigo-600">
                              {q.question}
                            </td>
                            <td className="p-2 text-sm">
                              {isEditing ? (
                                <select
                                  value={q.topic}
                                  onChange={(e) =>
                                    updateEditQuestion(q.id, {
                                      topic: e.target.value,
                                      subTopic: "",
                                    })
                                  }
                                  className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                                >
                                  {courseTopics.map((t) => (
                                    <option
                                      key={t.id}
                                      value={t.id}
                                    >{`שבוע ${t.week}: ${t.name}`}</option>
                                  ))}
                                </select>
                              ) : (
                                topicLabel(test.courseId, q.topic)
                              )}
                            </td>
                            <td className="p-2 text-xs text-slate-600">
                              {isEditing ? (
                                <select
                                  value={q.subTopic || ""}
                                  onChange={(e) =>
                                    updateEditQuestion(q.id, {
                                      subTopic: e.target.value,
                                    })
                                  }
                                  className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                                >
                                  <option value="">—</option>
                                  {(
                                    courseTopics.find((t) => t.id === q.topic)
                                      ?.sub || []
                                  ).map((s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                q.subTopic || ""
                              )}
                            </td>
                            <td className="p-2 text-sm">
                              {isEditing ? (
                                <div className="flex gap-1">
                                  <input
                                    type="number"
                                    min="0"
                                    value={q.score}
                                    onChange={(e) =>
                                      updateEditQuestion(q.id, {
                                        score: e.target.value,
                                      })
                                    }
                                    className="w-16 p-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                                  />
                                  <input
                                    type="number"
                                    min="1"
                                    value={q.total}
                                    onChange={(e) =>
                                      updateEditQuestion(q.id, {
                                        total: e.target.value,
                                      })
                                    }
                                    className="w-16 p-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                                  />
                                </div>
                              ) : (
                                <span
                                  className={`inline-flex px-3 py-1 rounded-full text-xs font-black shadow-sm ${
                                    Number(q.score) / Number(q.total) >= 0.85
                                      ? "bg-emerald-50 text-emerald-600"
                                      : Number(q.score) / Number(q.total) >=
                                          0.65
                                        ? "bg-amber-50 text-amber-600"
                                        : "bg-rose-50 text-rose-600"
                                  }`}
                                >
                                  {q.score}/{q.total}
                                </span>
                              )}
                            </td>
                            <td className="p-2 text-center">
                              {isEditing ? (
                                <input
                                  type="checkbox"
                                  checked={q.isImportant}
                                  onChange={(e) =>
                                    updateEditQuestion(q.id, {
                                      isImportant: e.target.checked,
                                    })
                                  }
                                />
                              ) : q.isImportant ? (
                                "✔"
                              ) : (
                                ""
                              )}
                            </td>
                            <td className="p-2 text-center">
                              {isEditing ? (
                                <input
                                  type="checkbox"
                                  checked={q.isDifficult || false}
                                  onChange={(e) =>
                                    updateEditQuestion(q.id, {
                                      isDifficult: e.target.checked,
                                    })
                                  }
                                />
                              ) : q.isDifficult ? (
                                "✔"
                              ) : (
                                ""
                              )}
                            </td>
                            <td className="p-2 text-center">
                              {isEditing ? (
                                <input
                                  type="checkbox"
                                  checked={q.isReview || false}
                                  onChange={(e) =>
                                    updateEditQuestion(q.id, {
                                      isReview: e.target.checked,
                                    })
                                  }
                                />
                              ) : q.isReview ? (
                                "↺"
                              ) : (
                                ""
                              )}
                            </td>
                            <td className="p-2 text-xs text-slate-600">
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={q.comments}
                                  onChange={(e) =>
                                    updateEditQuestion(q.id, {
                                      comments: e.target.value,
                                    })
                                  }
                                  className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                                />
                              ) : (
                                q.comments
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default LogView;
