import React from "react";

const CourseForm = ({
  courseDraft,
  setCourseDraft,
  addCourse,
  setShowCourseForm,
}) => {
  return (
    <div className="max-w-6xl mx-auto px-4 mt-4">
      <div className="soft-card bg-white p-4 rounded-3xl border border-slate-200 space-y-3">
        <div className="flex gap-3 flex-wrap">
          <input
            value={courseDraft.name}
            onChange={(e) =>
              setCourseDraft({ ...courseDraft, name: e.target.value })
            }
            placeholder="שם הקורס"
            className="p-2.5 bg-white border border-slate-200 rounded-xl w-40"
          />
          <input
            value={courseDraft.id}
            onChange={(e) =>
              setCourseDraft({ ...courseDraft, id: e.target.value })
            }
            placeholder="מזהה (אופציונלי)"
            className="p-2.5 bg-white border border-slate-200 rounded-xl w-40"
          />
          <input
            value={courseDraft.color}
            onChange={(e) =>
              setCourseDraft({ ...courseDraft, color: e.target.value })
            }
            type="color"
            className="p-2.5 bg-white border border-slate-200 rounded-xl w-28"
          />
        </div>
        <textarea
          value={courseDraft.topicsJson}
          onChange={(e) =>
            setCourseDraft({ ...courseDraft, topicsJson: e.target.value })
          }
          className="w-full h-32 p-3 bg-white border border-slate-200 rounded-xl text-xs font-mono"
          placeholder='הדבק JSON של topics: [{"id":"week1","week":1,"name":"נושא","sub":["תת 1"]}]'
        ></textarea>
        <div className="flex gap-3">
          <button
            onClick={addCourse}
            className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700"
          >
            שמור קורס
          </button>
          <button
            onClick={() => setShowCourseForm(false)}
            className="px-4 py-2 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200"
          >
            סגור
          </button>
        </div>
      </div>
    </div>
  );
};

export default CourseForm;
