import React, { useState, useEffect, useMemo, useRef } from "react";
import * as XLSX from "xlsx";
import {
  Plus,
  Save,
  Trash2,
  TrendingUp,
  Download,
  UploadCloud,
  History,
  LayoutDashboard,
  Database,
  ClipboardList,
  Star,
  Flame,
  BookOpen,
} from "lucide-react";

import {
  uuid,
  nextLetter,
  blankQuestion,
  saveDirHandle,
  loadDirHandle,
  verifyDirPermission,
  LETTERS,
} from "./utils/helpers";

import StatCard from "./components/StatCard";
import CourseForm from "./components/CourseForm";
import DashboardView from "./components/DashboardView";
import NotesView from "./components/NotesView";
import PlannerView from "./components/PlannerView";
import LogView from "./components/LogView";

const STORAGE_KEY = "studypulse_data_v1";

const App = () => {
  const [courses, setCourses] = useState(null);
  const [currentCourseId, setCurrentCourseId] = useState(
    () => localStorage.getItem("studypulse_current_course") || "micro",
  );
  const [tests, setTests] = useState([]);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isAdding, setIsAdding] = useState(false);

  const currentCourse =
    courses && Object.keys(courses).length
      ? courses[currentCourseId] || Object.values(courses)[0]
      : null;
  const courseTopics = currentCourse?.topics || [];

  const [newTest, setNewTest] = useState({
    year: "2025",
    semester: "א",
    session: "א",
    courseId: currentCourseId,
    questions: [blankQuestion(courseTopics)],
  });

  const fileInputRef = useRef(null);
  const [editingTestId, setEditingTestId] = useState(null);
  const [editBuffer, setEditBuffer] = useState(null);
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [courseDraft, setCourseDraft] = useState({
    id: "",
    name: "",
    color: "#0ea5e9",
    topicsJson: "",
  });
  const [notesFilter, setNotesFilter] = useState({ topic: "", subTopic: "" });

  const [planData, setPlanData] = useState(() => {
    const saved = localStorage.getItem("studypulse_plan_data");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return { headers: [], rows: [] };
  });

  const coursesFileInputRef = useRef(null);
  const [backupDirHandle, setBackupDirHandle] = useState(null);
  const [backupReady, setBackupReady] = useState(false);

  // Persist courses selection
  useEffect(() => {
    if (courses)
      localStorage.setItem(
        "studypulse_courses_config",
        JSON.stringify(courses),
      );
  }, [courses]);

  useEffect(() => {
    if (!courses) return;
    if (!courses[currentCourseId]) {
      const first = Object.keys(courses)[0];
      if (first) setCurrentCourseId(first);
    }
  }, [courses, currentCourseId]);

  useEffect(() => {
    if (!courses) return;
    localStorage.setItem("studypulse_current_course", currentCourseId);
    // reset new test template when switching course
    setNewTest((prev) => ({
      ...prev,
      courseId: currentCourseId,
      questions: [blankQuestion(courses[currentCourseId]?.topics || [])],
    }));
  }, [currentCourseId]);

  // Load courses from localStorage or assets file
  useEffect(() => {
    const stored = localStorage.getItem("studypulse_courses_config");
    if (stored) {
      try {
        setCourses(JSON.parse(stored));
        return;
      } catch (e) {
        console.error(e);
      }
    }
    fetch("/assets/courses.json")
      .then((r) => r.json())
      .then((data) => setCourses(data))
      .catch((e) => {
        console.error("Failed to load courses.json", e);
        setCourses({});
      });
  }, []);

  // Load data (depends on courses ready)
  useEffect(() => {
    if (!courses) return;
    (async () => {
      // migrate old micro_* keys if studypulse empty
      if (!localStorage.getItem(STORAGE_KEY)) {
        const old = localStorage.getItem("micro_g_study_data_v3");
        if (old) localStorage.setItem(STORAGE_KEY, old);
      }
      if (!localStorage.getItem("studypulse_courses_config")) {
        const oldCourses = localStorage.getItem("micro_courses_config");
        if (oldCourses)
          localStorage.setItem("studypulse_courses_config", oldCourses);
      }
      if (!localStorage.getItem("studypulse_current_course")) {
        const oldCurrent = localStorage.getItem("micro_current_course");
        if (oldCurrent)
          localStorage.setItem("studypulse_current_course", oldCurrent);
      }

      let baseTests = [];
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try {
          baseTests = JSON.parse(saved).map((t) => ({
            ...t,
            courseId: t.courseId || currentCourseId,
            courseName:
              t.courseName ||
              courses[t.courseId]?.name ||
              courses[currentCourseId]?.name,
          }));
        } catch (e) {
          console.error("Error loading data", e);
        }
      }

      // Legacy migration logic (omitted for brevity, assume modern data or basic migration)
      // If needed, we can copy the legacy migration block here, but for "Professional Code" we can probably skip deeply legacy "micro_g_study_data_v2"
      // unless strictly needed. I'll maintain the basic load.

      // Backup dir (user-chosen handle)
      let handleTests = [];
      const h = await loadDirHandle();
      if (h && (await verifyDirPermission(h, "readwrite"))) {
        setBackupDirHandle(h);
        setBackupReady(true);
        try {
          const fileHandle = await h.getFileHandle("studypulse_backup.json", {
            create: false,
          });
          const file = await fileHandle.getFile();
          const text = await file.text();
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed) && parsed.length) handleTests = parsed;
        } catch (e) {
          // ignore if not found
        }
      }

      // Bundled backup (project file)
      let bundledTests = [];
      try {
        const r = await fetch("./studypulse_backup.json", {
          cache: "no-cache",
        });
        if (r.ok) {
          const arr = await r.json();
          bundledTests = Array.isArray(arr) ? arr : [];
        }
      } catch (e) {}

      const merged = mergeTests(
        handleTests,
        mergeTests(bundledTests, baseTests),
      );
      if (merged.length) {
        setTests(merged);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      }
    })();
  }, [courses]);

  // Persist
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tests));
  }, [tests]);

  const filteredTests = useMemo(
    () => tests.filter((t) => t.courseId === currentCourseId),
    [tests, currentCourseId],
  );

  const allQuestions = useMemo(() => {
    return filteredTests.flatMap((test) =>
      test.questions.map((q) => ({
        ...q,
        year: test.year,
        semester: test.semester,
        session: test.session,
        testId: test.id,
        courseId: test.courseId,
      })),
    );
  }, [filteredTests]);

  const metrics = useMemo(() => {
    if (allQuestions.length === 0) {
      return {
        avgScore: 0,
        topicData: (currentCourse?.topics || []).map((t) => ({
          name: t.name,
          week: t.week,
          score: 0,
          count: 0,
        })),
        examTrend: [],
        totalTests: filteredTests.length,
        totalQuestions: 0,
        importantCount: 0,
        difficultCount: 0,
      };
    }

    const totalPossible = allQuestions.reduce(
      (a, c) => a + Number(c.total || 0),
      0,
    );
    const totalScored = allQuestions.reduce(
      (a, c) => a + Number(c.score || 0),
      0,
    );

    const topicData = (currentCourse?.topics || []).map((t) => {
      const label = `שבוע ${t.week}: ${t.name}`;
      const relevant = allQuestions.filter((q) => q.topic === t.id);
      if (!relevant.length)
        return { name: label, week: t.week, score: 0, count: 0 };
      const score = Math.round(
        (relevant.reduce((a, c) => a + Number(c.score || 0), 0) /
          relevant.reduce((a, c) => a + Number(c.total || 0), 0)) *
          100,
      );
      return { name: label, week: t.week, score, count: relevant.length };
    });

    const examTrend = [...filteredTests].reverse().map((test) => {
      const scored = test.questions.reduce(
        (a, c) => a + Number(c.score || 0),
        0,
      );
      const possible = test.questions.reduce(
        (a, c) => a + Number(c.total || 0),
        0,
      );
      return {
        name: `${test.year} ${test.session}`,
        score: possible ? Math.round((scored / possible) * 100) : 0,
      };
    });

    const importantCount = allQuestions.filter((q) => q.isImportant).length;
    const difficultCount = allQuestions.filter((q) => q.isDifficult).length;

    return {
      avgScore: totalPossible
        ? Math.round((totalScored / totalPossible) * 100)
        : 0,
      topicData,
      examTrend,
      totalTests: filteredTests.length,
      totalQuestions: allQuestions.length,
      importantCount,
      difficultCount,
    };
  }, [allQuestions, filteredTests, currentCourse]);

  const topicLabel = (courseId, topicId) => {
    if (!courses) return topicId;
    const t = (courses[courseId]?.topics || []).find((x) => x.id === topicId);
    return t ? `שבוע ${t.week}: ${t.name}` : topicId;
  };

  const mergeTests = (primary = [], secondary = []) => {
    const seen = new Set();
    const result = [];
    [...primary, ...secondary].forEach((t) => {
      if (!t || !t.id || seen.has(t.id)) return;
      seen.add(t.id);
      result.push(t);
    });
    return result;
  };

  const exportCourses = () => {
    if (!courses) return;
    const blob = new Blob([JSON.stringify(courses, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "courses.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const importCourses = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data || typeof data !== "object") throw new Error("bad format");
        setCourses(data);
        const first = Object.keys(data)[0];
        if (first) setCurrentCourseId(first);
        localStorage.setItem("studypulse_courses_config", JSON.stringify(data));
        alert("הקורסים נטענו בהצלחה");
      } catch (e) {
        console.error("Import courses failed", e);
        alert("ייבוא קורסים נכשל - ודא שזה JSON של אובייקט קורסים");
      }
    };
    reader.readAsText(file);
  };

  const handlePlanFile = (file) => {
    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = new Uint8Array(evt.target.result);
      const workbook = XLSX.read(data, { type: "array" });
      const sheetName = workbook.SheetNames[0];
      const ws = workbook.Sheets[sheetName];
      // Note: sheet_to_html requires xlsx utils; using full import * as XLSX
      const html = XLSX.utils.sheet_to_html(ws, {
        id: "plan-table",
        editable: false,
      });
      const arr = XLSX.utils.sheet_to_json(ws, { header: 1 });
      const headers = arr[0] || [];
      const rows = arr.slice(1);
      const packed = { headers, rows, html };
      setPlanData(packed);
      localStorage.setItem("studypulse_plan_data", JSON.stringify(packed));
    };
    reader.readAsArrayBuffer(file);
  };

  const addCourse = () => {
    try {
      const id =
        courseDraft.id ||
        courseDraft.name.trim().replace(/\s+/g, "_").toLowerCase();
      if (!id || !courseDraft.name) return alert("שם קורס חובה");
      const topics = JSON.parse(courseDraft.topicsJson || "[]");
      if (!Array.isArray(topics) || topics.length === 0)
        return alert("יש להזין topics כ-JSON של מערך אובייקטים");
      const newCourses = {
        ...(courses || {}),
        [id]: { name: courseDraft.name, color: courseDraft.color, topics },
      };
      setCourses(newCourses);
      setCurrentCourseId(id);
      setShowCourseForm(false);
      setCourseDraft({ id: "", name: "", color: "#0ea5e9", topicsJson: "" });
    } catch (e) {
      alert("פורמט topics לא חוקי (JSON)");
    }
  };

  // --- CRUD Handlers ---
  const updateQuestion = (qid, patch) => {
    setNewTest((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === qid ? { ...q, ...patch } : q,
      ),
    }));
  };

  const addQuestionRow = () => {
    setNewTest((prev) => {
      const last =
        prev.questions[prev.questions.length - 1] ||
        blankQuestion(courseTopics);
      const nextLetterVal = nextLetter(last.letter || "א");
      const clone = {
        ...last,
        id: uuid(),
        letter: nextLetterVal,
        question: `${last.num || "1"}${nextLetterVal}`,
        score: "",
        comments: "",
      };
      return { ...prev, questions: [...prev.questions, clone] };
    });
  };

  const addNewQuestionRow = () => {
    setNewTest((prev) => {
      const last =
        prev.questions[prev.questions.length - 1] ||
        blankQuestion(courseTopics);
      const nextNum = String(Number(last.num || 1) + 1);
      const clone = {
        ...last,
        id: uuid(),
        num: nextNum,
        letter: "א",
        question: `${nextNum}א`,
        score: "",
        comments: "",
      };
      return { ...prev, questions: [...prev.questions, clone] };
    });
  };

  const removeQuestionRow = (qid) => {
    setNewTest((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.id !== qid),
    }));
  };

  const handleAddTest = () => {
    if (!newTest.year || !newTest.session) return;
    const cleanQuestions = newTest.questions.filter(
      (q) => q.question && q.score !== "" && q.total !== "",
    );
    if (!cleanQuestions.length) return;
    const test = {
      ...newTest,
      id: uuid(),
      courseId: currentCourseId,
      courseName: currentCourse?.name,
      questions: cleanQuestions,
    };
    setTests((prev) => {
      const next = [test, ...prev];
      ensureBackupDir().then(() => triggerExportJSON(true, next));
      return next;
    });
    setIsAdding(false);
    setNewTest({
      year: newTest.year,
      semester: newTest.semester,
      session: newTest.session,
      courseId: currentCourseId,
      questions: [blankQuestion(courseTopics)],
    });
  };

  // --- Editing ---
  const startEdit = (test) => {
    setEditingTestId(test.id);
    setEditBuffer({
      ...test,
      questions: test.questions.map((q) => ({ ...q })),
    });
  };

  const cancelEdit = () => {
    setEditingTestId(null);
    setEditBuffer(null);
  };

  const updateEditQuestion = (qid, patch) => {
    setEditBuffer((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === qid ? { ...q, ...patch } : q,
      ),
    }));
  };

  const updateEditMeta = (patch) => {
    setEditBuffer((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const addEditQuestion = () => {
    setEditBuffer((prev) => {
      const last = prev.questions[prev.questions.length - 1] || blankQuestion();
      const nextLetterVal = nextLetter(last.letter || "א");
      const clone = {
        ...last,
        id: uuid(),
        letter: nextLetterVal,
        question: `${last.num || "1"}${nextLetterVal}`,
        score: "",
        comments: "",
      };
      return { ...prev, questions: [...prev.questions, clone] };
    });
  };

  const addEditNewQuestion = () => {
    setEditBuffer((prev) => {
      const last = prev.questions[prev.questions.length - 1] || blankQuestion();
      const nextNum = String(Number(last.num || 1) + 1);
      const clone = {
        ...last,
        id: uuid(),
        num: nextNum,
        letter: "א",
        question: `${nextNum}א`,
        score: "",
        comments: "",
      };
      return { ...prev, questions: [...prev.questions, clone] };
    });
  };

  const saveEdit = () => {
    if (!editBuffer) return;
    const clean = editBuffer.questions.filter(
      (q) => q.question && q.score !== "" && q.total !== "",
    );
    setTests((prev) => {
      const next = prev.map((t) =>
        t.id === editBuffer.id ? { ...editBuffer, questions: clean } : t,
      );
      ensureBackupDir().then(() => triggerExportJSON(true, next));
      return next;
    });
    cancelEdit();
  };

  const deleteTest = (id) => {
    if (window.confirm("למחוק את המבחן הזה?")) {
      setTests((prev) => {
        const next = prev.filter((t) => t.id !== id);
        ensureBackupDir().then(() => triggerExportJSON(true, next));
        return next;
      });
    }
  };

  const moveTest = (id, direction = "up") => {
    setTests((prev) => {
      const idx = prev.findIndex((t) => t.id === id);
      if (idx < 0) return prev;
      const courseId = prev[idx].courseId;
      const sameCourseIndices = prev
        .map((t, i) => ({ i, courseId: t.courseId }))
        .filter((x) => x.courseId === courseId)
        .map((x) => x.i);
      const positionInCourse = sameCourseIndices.indexOf(idx);
      const swapPos = positionInCourse + (direction === "up" ? -1 : 1);
      if (swapPos < 0 || swapPos >= sameCourseIndices.length) return prev;
      const swapWith = sameCourseIndices[swapPos];
      const next = [...prev];
      [next[idx], next[swapWith]] = [next[swapWith], next[idx]];
      ensureBackupDir().then(() => triggerExportJSON(true, next));
      return next;
    });
  };

  const resetData = () => {
    if (window.confirm("זה ימחק את כל היסטוריית המבחנים. להמשיך?")) {
      setTests([]);
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  // --- Export/Backup Logic ---
  const chooseBackupDir = async () => {
    if (!window.showDirectoryPicker) {
      alert(
        "הדפדפן לא תומך בבחירת תיקייה לכתיבה. אפשר להשתמש בייצוא ידני או בכרום/Edge.",
      );
      return;
    }
    try {
      const handle = await window.showDirectoryPicker();
      const ok = await verifyDirPermission(handle, "readwrite");
      if (!ok) return;
      setBackupDirHandle(handle);
      setBackupReady(true);
      await saveDirHandle(handle);
      alert("תיקיית גיבוי נבחרה. כל שמירה תיכתב לשם.");
    } catch (e) {
      if (e?.name !== "AbortError") {
        console.error("chooseBackupDir failed", e);
        alert("בחירת התיקייה נכשלה");
      }
    }
  };

  const ensureBackupDir = async () => {
    if (backupReady && backupDirHandle) return true;
    try {
      await chooseBackupDir();
      return backupReady && backupDirHandle;
    } catch {
      return false;
    }
  };

  const saveJsonToDir = async (text) => {
    if (!backupDirHandle) return false;
    try {
      const ok = await verifyDirPermission(backupDirHandle, "readwrite");
      if (!ok) return false;
      const fileHandle = await backupDirHandle.getFileHandle(
        "studypulse_backup.json",
        { create: true },
      );
      const writable = await fileHandle.createWritable();
      await writable.write(text);
      await writable.close();
      return true;
    } catch (e) {
      console.error("write json to backup dir failed", e);
      return false;
    }
  };

  const triggerExportJSON = async (auto = false, payload = tests) => {
    try {
      const jsonText = JSON.stringify(payload ?? tests, null, 2);
      const wroteToDir = await saveJsonToDir(jsonText);
      if (!wroteToDir && !auto) {
        const blob = new Blob([jsonText], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "studypulse_backup.json";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
      if (!auto && wroteToDir) alert("קובץ JSON עודכן בתיקיית הגיבוי שבחרת");
    } catch (e) {
      console.error("Export JSON failed", e);
      if (!auto) alert("הייצוא נכשל");
    }
  };

  const saveCsvToDir = async (csvText) => {
    if (!backupDirHandle) return false;
    try {
      const fileHandle = await backupDirHandle.getFileHandle(
        "studypulse_backup.csv",
        { create: true },
      );
      const writable = await fileHandle.createWritable();
      await writable.write(csvText);
      await writable.close();
      return true;
    } catch (e) {
      console.error("write to backup dir failed, falling back to download", e);
      return false;
    }
  };

  const triggerExportCSV = async () => {
    try {
      const rows = [
        [
          "course",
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
          "comments",
        ],
        ...tests.flatMap((test) =>
          test.questions.map((q) => [
            test.courseName || test.courseId || "",
            test.year,
            test.semester,
            test.session,
            q.question,
            topicLabel(test.courseId, q.topic),
            q.subTopic || "",
            q.score,
            q.total,
            q.isImportant ? "yes" : "no",
            q.isDifficult ? "yes" : "no",
            (q.comments || "").replace(/\"/g, '\"\"'),
          ]),
        ),
      ];
      const csv = rows
        .map((r) => r.map((v) => `"${v ?? ""}"`).join(","))
        .join("\n");
      const wroteToDir = await saveCsvToDir(csv);
      if (!wroteToDir) {
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "studypulse_backup.csv";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
      alert(wroteToDir ? "CSV נשמר בתיקיית הגיבוי" : "הורד CSV (ייצוא ידני)");
    } catch (e) {
      console.error("Export failed", e);
      alert("הייצוא נכשל");
    }
  };

  const handleImport = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!Array.isArray(data)) throw new Error("פורמט לא תקין");
        setTests(data);
        triggerExportJSON(true);
        alert("הנתונים יובאו בהצלחה");
      } catch (e) {
        console.error("Import failed", e);
        alert("הייבוא נכשל");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  // Auto-sync on tests change when directory handle exists
  useEffect(() => {
    if (!backupReady) return;
    triggerExportJSON(true);
  }, [tests, backupReady]);

  // --- Render ---

  if (!courses || !currentCourse) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        טוען קורסים...
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-12"
      dir="rtl"
    >
      <header className="soft-header border-b sticky top-0 z-20 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-col gap-3">
          <div className="flex items-center gap-4 justify-between">
            <div className="flex items-center gap-3">
              <div className="brand-logo">
                <img
                  src="/assets/logo.png"
                  alt="StudyPulse"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">StudyPulse</h1>
                <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest">
                  Exam planning • tracking • insights
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={currentCourseId}
                onChange={(e) => setCurrentCourseId(e.target.value)}
                className="text-sm font-bold text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2"
              >
                {Object.entries(courses || {}).map(([id, c]) => (
                  <option key={id} value={id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setShowCourseForm(!showCourseForm)}
                className="pill secondary"
              >
                קורס חדש
              </button>
              <button
                onClick={exportCourses}
                className="pill secondary text-indigo-700"
              >
                ייצוא קורסים
              </button>
              <button
                onClick={() => coursesFileInputRef.current?.click()}
                className="pill secondary text-emerald-700"
              >
                ייבוא קורסים
              </button>
              <input
                id="coursesImport"
                name="coursesImport"
                ref={coursesFileInputRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) =>
                  e.target.files?.[0] && importCourses(e.target.files[0])
                }
              />
            </div>
          </div>
          <div className="toolbar">
            <nav className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
              <button
                onClick={() => setActiveTab("dashboard")}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === "dashboard" ? "bg-white shadow-sm text-indigo-600" : "text-slate-500 hover:text-slate-800"}`}
              >
                <LayoutDashboard className="w-4 h-4" /> דשבורד
              </button>
              <button
                onClick={() => setActiveTab("log")}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === "log" ? "bg-white shadow-sm text-indigo-600" : "text-slate-500 hover:text-slate-800"}`}
              >
                <History className="w-4 h-4" /> יומן מבחנים
              </button>
              <button
                onClick={() => setActiveTab("notes")}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === "notes" ? "bg-white shadow-sm text-indigo-600" : "text-slate-500 hover:text-slate-800"}`}
              >
                <BookOpen className="w-4 h-4" /> הערות
              </button>
              <button
                onClick={() => setActiveTab("planner")}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === "planner" ? "bg-white shadow-sm text-indigo-600" : "text-slate-500 hover:text-slate-800"}`}
              >
                <LayoutDashboard className="w-4 h-4" /> תכנון תקופת מבחנים
              </button>
            </nav>
            <div className="flex gap-2 ml-auto">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="pill secondary text-emerald-700"
              >
                ייבוא
              </button>
              <button
                onClick={triggerExportCSV}
                className="pill secondary text-amber-700"
              >
                CSV
              </button>
              <button
                onClick={chooseBackupDir}
                className="pill secondary text-slate-600"
              >
                בחר תיקיית גיבוי
              </button>
              <button
                onClick={triggerExportJSON}
                className="pill secondary text-indigo-700"
              >
                JSON
              </button>
              <input
                id="dataImport"
                name="dataImport"
                ref={fileInputRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={handleImport}
              />
              <button
                onClick={resetData}
                className="pill icon secondary"
                title="איפוס נתונים"
              >
                <Database className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {showCourseForm && (
        <CourseForm
          courseDraft={courseDraft}
          setCourseDraft={setCourseDraft}
          addCourse={addCourse}
          setShowCourseForm={setShowCourseForm}
        />
      )}

      <main className="max-w-6xl mx-auto px-4 mt-8">
        {activeTab === "dashboard" && <DashboardView metrics={metrics} />}

        {activeTab === "log" && (
          <LogView
            isAdding={isAdding}
            setIsAdding={setIsAdding}
            newTest={newTest}
            setNewTest={setNewTest}
            updateQuestion={updateQuestion}
            removeQuestionRow={removeQuestionRow}
            addQuestionRow={addQuestionRow}
            addNewQuestionRow={addNewQuestionRow}
            handleAddTest={handleAddTest}
            courseTopics={courseTopics}
            topicLabel={topicLabel}
            tests={tests}
            filteredTests={filteredTests}
            editingTestId={editingTestId}
            startEdit={startEdit}
            cancelEdit={cancelEdit}
            saveEdit={saveEdit}
            editBuffer={editBuffer}
            updateEditMeta={updateEditMeta}
            updateEditQuestion={updateEditQuestion}
            addEditQuestion={addEditQuestion}
            addEditNewQuestion={addEditNewQuestion}
            deleteTest={deleteTest}
            moveTest={moveTest}
          />
        )}

        {activeTab === "notes" && (
          <NotesView
            notesFilter={notesFilter}
            setNotesFilter={setNotesFilter}
            courseTopics={courseTopics}
            allQuestions={allQuestions}
            topicLabel={topicLabel}
            filteredTests={filteredTests}
          />
        )}

        {activeTab === "planner" && (
          <PlannerView planData={planData} handlePlanFile={handlePlanFile} />
        )}
      </main>
    </div>
  );
};

export default App;
