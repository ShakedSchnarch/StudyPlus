export const LETTERS = [
  "א",
  "ב",
  "ג",
  "ד",
  "ה",
  "ו",
  "ז",
  "ח",
  "ט",
  "י",
  "כ",
  "ל",
  "מ",
  "נ",
  "ס",
  "ע",
  "פ",
  "צ",
  "ק",
  "ר",
  "ש",
  "ת",
];

// Safe UUID helper (fallback for browsers without crypto.randomUUID)
export const uuid = () => {
  if (window.crypto && typeof window.crypto.randomUUID === "function")
    return window.crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0,
      v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

export const nextLetter = (letter = "א") => {
  const idx = LETTERS.indexOf(letter);
  if (idx === -1) return "ב";
  return LETTERS[(idx + 1) % LETTERS.length];
};

export const blankQuestion = (topics = []) => ({
  id: uuid(),
  question: "1א",
  num: "1",
  letter: "א",
  topic: topics[0]?.id || "foundations",
  subTopic: "",
  score: "",
  total: 5,
  isDifficult: false,
  isImportant: false,
  isReview: false,
  comments: "",
});

// IndexedDB helpers for persisting directory handle
const HANDLE_DB = "studypulse-idb";
const HANDLE_STORE = "fs-handles";

export const openHandleDB = () =>
  new Promise((resolve, reject) => {
    const req = indexedDB.open(HANDLE_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(HANDLE_STORE))
        db.createObjectStore(HANDLE_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

export const saveDirHandle = async (handle) => {
  try {
    const db = await openHandleDB();
    const tx = db.transaction(HANDLE_STORE, "readwrite");
    tx.objectStore(HANDLE_STORE).put(handle, "backupDir");
    await tx.complete;
  } catch (e) {
    console.error("saveDirHandle failed", e);
  }
};

export const loadDirHandle = async () => {
  try {
    const db = await openHandleDB();
    const tx = db.transaction(HANDLE_STORE, "readonly");
    const req = tx.objectStore(HANDLE_STORE).get("backupDir");
    return await new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.error("loadDirHandle failed", e);
    return null;
  }
};

export const verifyDirPermission = async (handle, mode = "readwrite") => {
  if (!handle || !handle.queryPermission) return false;
  const perm = await handle.queryPermission({ mode });
  if (perm === "granted") return true;
  if (handle.requestPermission) {
    const req = await handle.requestPermission({ mode });
    return req === "granted";
  }
  return false;
};
