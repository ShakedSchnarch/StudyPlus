import React, { useState, useEffect, useMemo, useRef } from "react";
import * as XLSX from "xlsx";
import {
  History,
  LayoutDashboard,
  Database,
  BookOpen,
} from "lucide-react";

import {
  uuid,
  nextLetter,
  blankQuestion,
  saveDirHandle,
  loadDirHandle,
  verifyDirPermission,
} from "./utils/helpers";

import CourseForm from "./components/CourseForm";
import DashboardView from "./components/DashboardView";
import NotesView from "./components/NotesView";
import PlannerView from "./components/PlannerView";
import LogView from "./components/LogView";

const STORAGE_KEY = "studypulse_data_v1";
const DRAFT_KEY_PREFIX = "studypulse_exam_draft_v1";
const IS_ADDING_KEY = "studypulse_is_adding";
const ALGO_COURSE_ID = "algo";

const SESSION_ORDER = { א: 1, ב: 2, ג: 3, מיוחד: 4 };
const SEMESTER_ORDER = { א: 1, ב: 2, קיץ: 3 };

const currentYear = () => String(new Date().getFullYear());
const draftKey = (courseId) => `${DRAFT_KEY_PREFIX}_${courseId}`;

const defaultQuestionsForCourse = (courseId, topics) => {
  if (courseId === ALGO_COURSE_ID) {
    return Array.from({ length: 5 }, (_, idx) => {
      const questionNum = String(idx + 1);
      return {
        ...blankQuestion(topics),
        id: uuid(),
        num: questionNum,
        letter: "א",
        question: `${questionNum}א`,
        total: 20,
        score: "",
      };
    });
  }
  return [blankQuestion(topics)];
};

const defaultTestDraft = (courseId, topics, base = {}) => ({
  year: base.year || currentYear(),
  semester: base.semester || "א",
  session: base.session || "א",
  courseId,
  questions: defaultQuestionsForCourse(courseId, topics),
});

const normalizeQuestions = (questions, topics, courseId) => {
  const defaultQuestion = {
    ...blankQuestion(topics),
    ...(courseId === ALGO_COURSE_ID ? { total: 20 } : {}),
  };
  if (!Array.isArray(questions) || questions.length === 0)
    return defaultQuestionsForCourse(courseId, topics);
  return questions.map((q, idx) => ({
    ...defaultQuestion,
    ...q,
    id: q?.id || uuid(),
    num: q?.num || "1",
    letter: q?.letter || "א",
    question: q?.question || `${q?.num || idx + 1}${q?.letter || "א"}`,
  }));
};

const loadCourseDraft = (courseId, topics) => {
  const raw = localStorage.getItem(draftKey(courseId));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return {
      ...defaultTestDraft(courseId, topics, parsed),
      courseId,
      questions: normalizeQuestions(parsed.questions, topics, courseId),
    };
  } catch (e) {
    console.error("Failed to parse exam draft", e);
    return null;
  }
};

const mergeTopicLists = (baseTopics = [], storedTopics = []) => {
  if (!Array.isArray(storedTopics) || storedTopics.length === 0) return baseTopics;
  const storedById = new Map(storedTopics.map((t) => [t.id, t]));
  const merged = baseTopics.map((baseTopic) => {
    const storedTopic = storedById.get(baseTopic.id);
    if (!storedTopic) return baseTopic;
    return {
      ...baseTopic,
      ...storedTopic,
      sub:
        Array.isArray(storedTopic.sub) && storedTopic.sub.length
          ? storedTopic.sub
          : baseTopic.sub || [],
    };
  });
  storedTopics.forEach((topic) => {
    if (!baseTopics.find((baseTopic) => baseTopic.id === topic.id))
      merged.push(topic);
  });
  return merged;
};

const mergeCoursesConfig = (bundledCourses = {}, storedCourses = {}) => {
  const merged = { ...bundledCourses };
  Object.entries(storedCourses || {}).forEach(([id, storedCourse]) => {
    if (!merged[id]) {
      merged[id] = storedCourse;
      return;
    }
    const isAlgorithmsCourse = id === "algo";
    merged[id] = {
      ...merged[id],
      ...storedCourse,
      topics: isAlgorithmsCourse
        ? merged[id].topics
        : mergeTopicLists(merged[id].topics || [], storedCourse.topics || []),
    };
  });
  return merged;
};

const App = () => {
  const [courses, setCourses] = useState(null);
  const [currentCourseId, setCurrentCourseId] = useState(
    () => localStorage.getItem("studypulse_current_course") || "micro",
  );
  const [tests, setTests] = useState([]);
  const [activeTab, setActiveTab] = useState(
    () => localStorage.getItem("studypulse_active_tab") || "dashboard",
  );
  const [isAdding, setIsAdding] = useState(
    () => localStorage.getItem(IS_ADDING_KEY) === "1",
  );

  const currentCourse =
    courses && Object.keys(courses).length
      ? courses[currentCourseId] || Object.values(courses)[0]
      : null;
  const courseTopics = currentCourse?.topics || [];

  const [newTest, setNewTest] = useState(() =>
    defaultTestDraft(currentCourseId, []),
  );
  const [draftSavedAt, setDraftSavedAt] = useState(null);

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
    localStorage.setItem(IS_ADDING_KEY, isAdding ? "1" : "0");
  }, [isAdding]);

  useEffect(() => {
    localStorage.setItem("studypulse_active_tab", activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (!courses) return;
    localStorage.setItem("studypulse_current_course", currentCourseId);
    const topics = courses[currentCourseId]?.topics || [];
    const savedDraft = loadCourseDraft(currentCourseId, topics);
    setNewTest(savedDraft || defaultTestDraft(currentCourseId, topics));
    setDraftSavedAt(savedDraft?.updatedAt || null);
    if (savedDraft?.questions?.length) setIsAdding(true);
  }, [courses, currentCourseId]);

  // Load courses from localStorage or assets file
  useEffect(() => {
    (async () => {
      try {
        const bundledResponse = await fetch("/assets/courses.json", {
          cache: "no-cache",
        });
        const bundledCourses = bundledResponse.ok
          ? await bundledResponse.json()
          : {};
        let storedCourses = {};
        const stored = localStorage.getItem("studypulse_courses_config");
        if (stored) {
          try {
            storedCourses = JSON.parse(stored);
          } catch (e) {
            console.error("Failed to parse stored courses", e);
          }
        }
        setCourses(mergeCoursesConfig(bundledCourses, storedCourses));
      } catch (e) {
        console.error("Failed to load courses.json", e);
        setCourses({});
      }
    })();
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

  useEffect(() => {
    if (!courses || !currentCourseId || !newTest) return;
    const topics = courses[currentCourseId]?.topics || [];
    const payload = {
      ...newTest,
      courseId: currentCourseId,
      questions: normalizeQuestions(newTest.questions, topics, currentCourseId),
      updatedAt: Date.now(),
    };
    localStorage.setItem(draftKey(currentCourseId), JSON.stringify(payload));
    setDraftSavedAt(payload.updatedAt);
  }, [courses, currentCourseId, newTest]);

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
    const topics = currentCourse?.topics || [];
    const emptyTopicData = topics.map((topic) => ({
      id: topic.id,
      name: `שבוע ${topic.week}: ${topic.name}`,
      shortName: topic.name,
      week: topic.week,
      score: 0,
      count: 0,
    }));
    const emptyBuckets = [
      { range: "0-59", count: 0 },
      { range: "60-69", count: 0 },
      { range: "70-79", count: 0 },
      { range: "80-89", count: 0 },
      { range: "90-100", count: 0 },
    ];
    const emptyMetrics = {
      avgScore: 0,
      topicData: emptyTopicData,
      examTrend: [],
      totalTests: filteredTests.length,
      totalQuestions: 0,
      importantCount: 0,
      difficultCount: 0,
      scoreBuckets: emptyBuckets,
      passRate: 0,
      topicCoverage: 0,
      scoreDelta: null,
      strongestTopic: null,
      weakestTopic: null,
      weakSubTopics: [],
    };
    if (allQuestions.length === 0) return emptyMetrics;

    const normalizedQuestions = allQuestions
      .map((question) => {
        const score = Number(question.score);
        const total = Number(question.total);
        if (!Number.isFinite(score) || !Number.isFinite(total) || total <= 0)
          return null;
        const boundedScore = Math.min(Math.max(score, 0), total);
        return {
          ...question,
          score: boundedScore,
          total,
          percent: Math.round((boundedScore / total) * 100),
        };
      })
      .filter(Boolean);

    if (normalizedQuestions.length === 0) {
      return {
        ...emptyMetrics,
        totalQuestions: allQuestions.length,
      };
    }

    const topicNameById = new Map(topics.map((topic) => [topic.id, topic.name]));
    const topicStats = new Map(
      topics.map((topic) => [
        topic.id,
        { scoreSum: 0, totalSum: 0, count: 0 },
      ]),
    );
    const subTopicStats = new Map();
    normalizedQuestions.forEach((question) => {
      if (topicStats.has(question.topic)) {
        const stat = topicStats.get(question.topic);
        stat.scoreSum += question.score;
        stat.totalSum += question.total;
        stat.count += 1;
      }
      const subTopicName = question.subTopic || "ללא תת-נושא";
      const subKey = `${question.topic}::${subTopicName}`;
      if (!subTopicStats.has(subKey)) {
        subTopicStats.set(subKey, {
          topicName: topicNameById.get(question.topic) || question.topic,
          subTopic: subTopicName,
          scoreSum: 0,
          totalSum: 0,
          count: 0,
        });
      }
      const subStat = subTopicStats.get(subKey);
      subStat.scoreSum += question.score;
      subStat.totalSum += question.total;
      subStat.count += 1;
    });

    const topicData = emptyTopicData.map((topic) => {
      const stat = topicStats.get(topic.id);
      if (!stat || stat.count === 0) return topic;
      return {
        ...topic,
        score: stat.totalSum ? Math.round((stat.scoreSum / stat.totalSum) * 100) : 0,
        count: stat.count,
      };
    });

    const examTrend = [...filteredTests]
      .map((test) => {
        const scored = test.questions.reduce((sum, question) => {
          const value = Number(question.score);
          return Number.isFinite(value) ? sum + value : sum;
        }, 0);
        const possible = test.questions.reduce((sum, question) => {
          const value = Number(question.total);
          return Number.isFinite(value) && value > 0 ? sum + value : sum;
        }, 0);
        return {
          year: test.year,
          semester: test.semester,
          session: test.session,
          name: `${test.year} ${test.semester}/${test.session}`,
          score: possible ? Math.round((scored / possible) * 100) : 0,
        };
      })
      .sort((a, b) => {
        const yearDelta = (Number(a.year) || 0) - (Number(b.year) || 0);
        if (yearDelta !== 0) return yearDelta;
        const semesterDelta =
          (SEMESTER_ORDER[a.semester] || 99) - (SEMESTER_ORDER[b.semester] || 99);
        if (semesterDelta !== 0) return semesterDelta;
        return (SESSION_ORDER[a.session] || 99) - (SESSION_ORDER[b.session] || 99);
      });

    const scoreBuckets = [
      { range: "0-59", count: 0 },
      { range: "60-69", count: 0 },
      { range: "70-79", count: 0 },
      { range: "80-89", count: 0 },
      { range: "90-100", count: 0 },
    ];
    normalizedQuestions.forEach((question) => {
      const score = Math.max(0, Math.min(100, question.percent));
      if (score < 60) scoreBuckets[0].count += 1;
      else if (score < 70) scoreBuckets[1].count += 1;
      else if (score < 80) scoreBuckets[2].count += 1;
      else if (score < 90) scoreBuckets[3].count += 1;
      else scoreBuckets[4].count += 1;
    });

    const subTopicRows = [...subTopicStats.values()].map((stat) => ({
      topicName: stat.topicName,
      subTopic: stat.subTopic,
      count: stat.count,
      score: stat.totalSum ? Math.round((stat.scoreSum / stat.totalSum) * 100) : 0,
    }));
    let weakSubTopics = subTopicRows
      .filter((stat) => stat.count >= 2)
      .sort((a, b) => a.score - b.score || b.count - a.count)
      .slice(0, 5);
    if (weakSubTopics.length === 0) {
      weakSubTopics = subTopicRows
        .sort((a, b) => a.score - b.score || b.count - a.count)
        .slice(0, 5);
    }

    const totalPossible = normalizedQuestions.reduce(
      (sum, question) => sum + question.total,
      0,
    );
    const totalScored = normalizedQuestions.reduce(
      (sum, question) => sum + question.score,
      0,
    );
    const coveredTopics = topicData.filter((topic) => topic.count > 0);
    const strongestTopic = [...coveredTopics].sort((a, b) => b.score - a.score)[0] || null;
    const weakestTopic = [...coveredTopics].sort((a, b) => a.score - b.score)[0] || null;
    const lastExam = examTrend[examTrend.length - 1];
    const prevExam = examTrend[examTrend.length - 2];

    return {
      avgScore: totalPossible ? Math.round((totalScored / totalPossible) * 100) : 0,
      topicData,
      examTrend,
      totalTests: filteredTests.length,
      totalQuestions: normalizedQuestions.length,
      importantCount: normalizedQuestions.filter((q) => q.isImportant).length,
      difficultCount: normalizedQuestions.filter((q) => q.isDifficult).length,
      scoreBuckets,
      passRate: Math.round(
        (normalizedQuestions.filter((q) => q.percent >= 60).length /
          normalizedQuestions.length) *
          100,
      ),
      topicCoverage: topics.length
        ? Math.round((coveredTopics.length / topics.length) * 100)
        : 0,
      scoreDelta:
        lastExam && prevExam ? Math.round(lastExam.score - prevExam.score) : null,
      strongestTopic,
      weakestTopic,
      weakSubTopics,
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

  const resetDraftForCourse = (base = {}) => {
    const draft = defaultTestDraft(currentCourseId, courseTopics, base);
    setNewTest(draft);
    return draft;
  };

  const clearCurrentDraft = () => {
    localStorage.removeItem(draftKey(currentCourseId));
    setDraftSavedAt(null);
    resetDraftForCourse();
  };

  const fillMissingTotals = (total = 5) => {
    setNewTest((prev) => ({
      ...prev,
      questions: prev.questions.map((question) =>
        question.total === "" || question.total == null
          ? { ...question, total }
          : question,
      ),
    }));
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
        isReview: false,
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
        isReview: false,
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
    localStorage.removeItem(draftKey(currentCourseId));
    setDraftSavedAt(null);
    setIsAdding(false);
    resetDraftForCourse({
      year: newTest.year,
      semester: newTest.semester,
      session: newTest.session,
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
        isReview: false,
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
        isReview: false,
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
      Object.keys(localStorage)
        .filter((key) => key.startsWith(DRAFT_KEY_PREFIX))
        .forEach((key) => localStorage.removeItem(key));
      clearCurrentDraft();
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
          "review",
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
            q.isReview ? "yes" : "no",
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
            fillMissingTotals={fillMissingTotals}
            clearCurrentDraft={clearCurrentDraft}
            draftSavedAt={draftSavedAt}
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
