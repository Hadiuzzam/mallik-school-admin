import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { get, set } from "firebase/database";
import {
  deleteObject,
  getDownloadURL,
  ref as storageRef,
  uploadBytesResumable,
} from "firebase/storage";
import {
  Bell,
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  GalleryHorizontalEnd,
  GraduationCap,
  Home,
  ImagePlus,
  LayoutDashboard,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Megaphone,
  Menu,
  Phone,
  Plus,
  Settings,
  Trash2,
  UploadCloud,
  Users,
  X,
} from "lucide-react";
import "./styles.css";
import { siteContentRef, storage } from "./firebase";

const storageKey = "mallik-admin-content-v1";

const initialContent = {
  institution: {
    nameBn: "মল্লিক ইন্টারন্যাশনাল স্কুল অ্যান্ড কলেজ",
    nameEn: "Mallik International School & College",
    locationBn: "ধানবান্ধি, সিরাজগঞ্জ",
    locationEn: "Dhanbandhi, Sirajganj",
    email: "info@mallikschoolcollege.edu.bd",
    phone: "+880 1711-000000",
    established: "2010",
  },
  hero: {
    titleBn: "মল্লিক ইন্টারন্যাশনাল স্কুল অ্যান্ড কলেজ",
    titleEn: "Mallik International School & College",
    subtitleBn:
      "নৈতিকতা, আধুনিক শিক্ষা ও প্রযুক্তিনির্ভর শেখার পরিবেশ নিয়ে সিরাজগঞ্জের শিক্ষার্থীদের জন্য একটি সমন্বিত শিক্ষা প্রতিষ্ঠান।",
    subtitleEn:
      "An integrated learning campus for Sirajganj, built around values, modern academics, and technology-enabled learning.",
    imageStatus: "Demo hero image active",
  },
  stats: [
    { labelBn: "শিক্ষার্থী", labelEn: "Students", value: 1850, suffix: "+" },
    { labelBn: "শিক্ষক ও স্টাফ", labelEn: "Teachers & Staff", value: 82, suffix: "" },
    { labelBn: "শিক্ষা বিভাগ", labelEn: "Academic Divisions", value: 4, suffix: "" },
    { labelBn: "পরীক্ষার সাফল্য", labelEn: "Exam Success", value: 97, suffix: "%" },
  ],
  ticker: [
    "হিফজ ও নূরানী বিভাগে ভর্তি চলছে",
    "একাদশ শ্রেণির ওরিয়েন্টেশন প্রোগ্রাম ২২ জুলাই ২০২৬",
    "আবাসিক শিক্ষার্থীদের জন্য নতুন রুটিন প্রকাশ",
  ],
  notices: [
    { title: "২০২৬ শিক্ষাবর্ষে ভর্তি আবেদন শুরু", category: "ভর্তি", date: "২৮ জুলাই ২০২৬", status: "Published" },
    { title: "ষষ্ঠ থেকে দশম শ্রেণির অর্ধবার্ষিক পরীক্ষার রুটিন", category: "পরীক্ষা", date: "২৫ জুলাই ২০২৬", status: "Published" },
    { title: "অভিভাবক সমাবেশের সময়সূচি প্রকাশ", category: "প্রশাসন", date: "১৮ জুলাই ২০২৬", status: "Draft" },
  ],
  downloads: ["ভর্তি নির্দেশিকা", "আবেদন ফরম", "ক্লাস রুটিন", "Academic calendar"],
  leadership: {
    principalTitle: "অধ্যক্ষের বাণী",
    principalMessage: "আমরা চাই প্রতিটি শিক্ষার্থী আত্মবিশ্বাসী, সৃজনশীল এবং দায়িত্বশীল নাগরিক হিসেবে বেড়ে উঠুক।",
    chairmanTitle: "সভাপতির বার্তা",
    chairmanMessage: "অভিভাবক, শিক্ষক ও শিক্ষার্থীদের মধ্যে স্বচ্ছ যোগাযোগই একটি শক্তিশালী প্রতিষ্ঠানের ভিত্তি।",
  },
  gallery: [
    { title: "কুরআন ক্লাস", status: "Active" },
    { title: "পরীক্ষা কার্যক্রম", status: "Active" },
    { title: "ক্যাম্পাস মুহূর্ত", status: "Active" },
  ],
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function prepareContentForSave(value) {
  const next = clone(value);

  next.notices = (next.notices || []).map(({ _adminId, ...notice }) => notice);
  next.downloads = (next.downloads || [])
    .map(({ _adminId, ...item }) => ({
      title: String(item.title || "").trim(),
      fileUrl: item.fileUrl || "",
      fileName: item.fileName || "",
      fileType: item.fileType || "",
      storagePath: item.storagePath || "",
    }))
    .filter((item) => item.title || item.fileUrl);

  return next;
}

function serializeContentForSave(value) {
  return JSON.stringify(prepareContentForSave(value));
}

function createNoticeAdminId() {
  return `notice-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createDownloadAdminId() {
  return `download-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeDownloadItem(item) {
  if (typeof item === "string") {
    return {
      _adminId: createDownloadAdminId(),
      title: item,
      fileUrl: "",
      fileName: "",
      fileType: "",
      storagePath: "",
    };
  }

  return {
    _adminId: item?._adminId || createDownloadAdminId(),
    title: item?.title || item?.fileName || "",
    fileUrl: item?.fileUrl || "",
    fileName: item?.fileName || "",
    fileType: item?.fileType || "",
    storagePath: item?.storagePath || "",
  };
}

function normalizeNoticeAdminIds(value) {
  const next = clone(value);
  next.notices = (next.notices || []).map((notice) => ({
    ...notice,
    _adminId: notice._adminId || createNoticeAdminId(),
  }));
  next.downloads = (next.downloads || []).map(normalizeDownloadItem);
  return next;
}

function loadContent() {
  try {
    const saved = localStorage.getItem(storageKey);
    return normalizeNoticeAdminIds(saved ? JSON.parse(saved) : initialContent);
  } catch {
    return normalizeNoticeAdminIds(initialContent);
  }
}

function Field({ label, value, onChange, textarea = false, type = "text" }) {
  return (
    <label className="field">
      <span>{label}</span>
      {textarea ? (
        <textarea value={value} rows={4} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input type={type} value={value} onChange={(event) => onChange(event.target.value)} />
      )}
    </label>
  );
}

function StatCard({ label, value, icon: Icon }) {
  return (
    <article className="metric-card">
      <Icon size={20} />
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function App() {
  const [loggedIn, setLoggedIn] = useState(() => sessionStorage.getItem("mallik-admin-session") === "yes");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [activeTab, setActiveTab] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [noticeDeleteIndex, setNoticeDeleteIndex] = useState(null);
  const [downloadDeleteIndex, setDownloadDeleteIndex] = useState(null);
  const [downloadUploadState, setDownloadUploadState] = useState({});
  const [content, setContent] = useState(loadContent);
  const [savedAt, setSavedAt] = useState("");
  const [cloudStatus, setCloudStatus] = useState("Saved");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const autoSaveTimerRef = useRef(null);
  const autoSaveReadyRef = useRef(false);
  const saveQueueRef = useRef(Promise.resolve());
  const pendingSavesRef = useRef(0);
  const lastQueuedContentRef = useRef("");
  const contentRef = useRef(content);

  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  useEffect(() => {
    let mounted = true;

    async function loadCloudContent() {
      try {
        setCloudStatus("Loading data...");
        const snapshot = await get(siteContentRef);
        if (!mounted) return;

        if (snapshot.exists()) {
          const cloudContent = normalizeNoticeAdminIds(snapshot.val());
          setContent(cloudContent);
          localStorage.setItem(storageKey, JSON.stringify(cloudContent));
          lastQueuedContentRef.current = serializeContentForSave(cloudContent);
          setCloudStatus("Content loaded");
        } else {
          const cleanContent = prepareContentForSave(content);
          await set(siteContentRef, cleanContent);
          lastQueuedContentRef.current = JSON.stringify(cleanContent);
          localStorage.setItem(storageKey, JSON.stringify(content));
          setSavedAt(new Date().toLocaleTimeString("bn-BD"));
          setCloudStatus("Initial content saved");
        }

        autoSaveReadyRef.current = true;
      } catch (error) {
        if (!mounted) return;
        console.error("Realtime Database load failed", error);
        autoSaveReadyRef.current = true;
        setSaveError(true);
        setCloudStatus("Connection problem");
      }
    }

    loadCloudContent();

    return () => {
      mounted = false;
    };
  }, []);

  const publishedNotices = useMemo(
    () => content.notices.filter((notice) => notice.status === "Published").length,
    [content.notices]
  );

  const addNotice = () => {
    const newId = createNoticeAdminId();
    const today = new Date().toLocaleDateString("bn-BD", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    setContent((current) => {
      const next = clone(current);
      next.notices = [
        {
          _adminId: newId,
          title: "",
          category: "সাধারণ",
          date: today,
          status: "Draft",
        },
        ...(next.notices || []),
      ];
      return next;
    });

    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        const item = document.querySelector(`[data-notice-id="${newId}"]`);
        if (item) {
          item.scrollIntoView({ behavior: "smooth", block: "center" });
          item.querySelector("input")?.focus();
        }
      }, 50);
    });
  };

  const addDownload = () => {
    const newId = createDownloadAdminId();

    setContent((current) => {
      const next = clone(current);
      next.downloads = [
        ...(next.downloads || []),
        {
          _adminId: newId,
          title: "",
          fileUrl: "",
          fileName: "",
          fileType: "",
          storagePath: "",
        },
      ];
      return next;
    });

    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        const item = document.querySelector(`[data-download-id="${newId}"]`);
        if (item) {
          item.scrollIntoView({ behavior: "smooth", block: "center" });
          item.querySelector('input[type="text"]')?.focus();
        }
      }, 50);
    });
  };

  const uploadDownloadFile = (index, file) => {
    if (!file) return;

    const maxSize = 15 * 1024 * 1024;
    if (file.size > maxSize) {
      window.alert("File is too large. Maximum allowed size is 15 MB.");
      return;
    }

    const currentItem = normalizeDownloadItem(content.downloads[index]);
    const adminId = currentItem._adminId;
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-");
    const storagePath = `mallik-school/downloads/${Date.now()}-${safeName}`;
    const fileRef = storageRef(storage, storagePath);

    setDownloadUploadState((current) => ({
      ...current,
      [adminId]: { uploading: true, progress: 0, error: "" },
    }));

    const uploadTask = uploadBytesResumable(fileRef, file, {
      contentType: file.type || "application/octet-stream",
      contentDisposition: `attachment; filename="${safeName}"`,
    });

    uploadTask.on(
      "state_changed",
      (snapshot) => {
        const progress = snapshot.totalBytes
          ? Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)
          : 0;

        setDownloadUploadState((current) => ({
          ...current,
          [adminId]: { uploading: true, progress, error: "" },
        }));
      },
      (error) => {
        console.error("School file upload failed", error);
        setDownloadUploadState((current) => ({
          ...current,
          [adminId]: {
            uploading: false,
            progress: 0,
            error: "Upload failed. Check Firebase Storage access.",
          },
        }));
      },
      async () => {
        try {
          const fileUrl = await getDownloadURL(uploadTask.snapshot.ref);
          const nextContent = clone(content);
          const previous = normalizeDownloadItem(nextContent.downloads[index]);

          nextContent.downloads[index] = {
            ...previous,
            _adminId: adminId,
            title: previous.title || file.name.replace(/\.[^.]+$/, ""),
            fileUrl,
            fileName: file.name,
            fileType: file.type || "",
            storagePath,
          };

          commitContent(nextContent);

          if (previous.storagePath && previous.storagePath !== storagePath) {
            deleteObject(storageRef(storage, previous.storagePath)).catch(() => {});
          }

          setDownloadUploadState((current) => ({
            ...current,
            [adminId]: { uploading: false, progress: 100, error: "" },
          }));
        } catch (error) {
          console.error("Could not finalize uploaded school file", error);
          setDownloadUploadState((current) => ({
            ...current,
            [adminId]: {
              uploading: false,
              progress: 0,
              error: "Upload finished, but the download URL could not be saved.",
            },
          }));
        }
      }
    );
  };

  const deleteDownload = async (index) => {
    const item = normalizeDownloadItem(content.downloads[index]);

    if (item.storagePath) {
      try {
        await deleteObject(storageRef(storage, item.storagePath));
      } catch (error) {
        if (error?.code !== "storage/object-not-found") {
          console.warn("School Storage file delete failed", error);
        }
      }
    }

    const nextContent = clone(content);
    nextContent.downloads = (nextContent.downloads || []).filter(
      (_, itemIndex) => itemIndex !== index
    );
    commitContent(nextContent);
    setDownloadDeleteIndex(null);
  };

  const update = (path, value) => {
    setContent((current) => {
      const next = clone(current);
      let pointer = next;
      path.slice(0, -1).forEach((key) => {
        pointer = pointer[key];
      });
      pointer[path.at(-1)] = value;
      return next;
    });
  };

  const persistContent = (nextContent) => {
    const cleanContent = prepareContentForSave(nextContent);
    const serialized = JSON.stringify(cleanContent);

    lastQueuedContentRef.current = serialized;
    localStorage.setItem(storageKey, JSON.stringify(nextContent));
    setSaveError(false);
    setCloudStatus("Saving...");
    setIsSaving(true);
    pendingSavesRef.current += 1;

    const task = async () => {
      try {
        await set(siteContentRef, cleanContent);
        setSavedAt(new Date().toLocaleTimeString("bn-BD"));
        setCloudStatus("Auto-saved");
      } catch (error) {
        console.error("Firebase save failed", error);
        setSaveError(true);
        setCloudStatus("Save failed");
      } finally {
        pendingSavesRef.current = Math.max(0, pendingSavesRef.current - 1);
        if (pendingSavesRef.current === 0) {
          setIsSaving(false);
        }
      }
    };

    saveQueueRef.current = saveQueueRef.current.catch(() => {}).then(task);
    return saveQueueRef.current;
  };

  const commitContent = (nextContent) => {
    setContent(nextContent);
    persistContent(nextContent);
  };

  useEffect(() => {
    if (!autoSaveReadyRef.current) return;

    localStorage.setItem(storageKey, JSON.stringify(content));
    const serialized = serializeContentForSave(content);

    if (serialized === lastQueuedContentRef.current) return;

    window.clearTimeout(autoSaveTimerRef.current);
    setCloudStatus("Changes pending...");

    autoSaveTimerRef.current = window.setTimeout(() => {
      persistContent(content);
    }, 800);

    return () => window.clearTimeout(autoSaveTimerRef.current);
  }, [content]);

  const login = (event) => {
    event.preventDefault();

    if (password === "123456") {
      sessionStorage.setItem("mallik-admin-session", "yes");
      setLoginError("");
      setLoggedIn(true);
      return;
    }

    setLoginError("ভুল পাসওয়ার্ড। আবার চেষ্টা করুন।");
  };

  const tabs = [
    ["dashboard", "ড্যাশবোর্ড", LayoutDashboard],
    ["institution", "প্রতিষ্ঠান", Home],
    ["hero", "হিরো সেকশন", ImagePlus],
    ["notices", "নোটিশ", Megaphone],
    ["admission", "ভর্তি/ডাউনলোড", Download],
    ["leadership", "অধ্যক্ষ/সভাপতি", Users],
    ["gallery", "গ্যালারি", GalleryHorizontalEnd],
    ["settings", "সেটিংস", Settings],
  ];

  if (!loggedIn) {
    return (
      <main className="login-page">
        <section className="login-card">
          <div className="login-mark">
            <GraduationCap size={34} />
          </div>
          <p className="eyebrow">Admin Portal</p>
          <h1>মল্লিক ইন্টারন্যাশনাল স্কুল অ্যান্ড কলেজ</h1>
          <p>ওয়েবসাইটের পরিবর্তনশীল তথ্য নিয়ন্ত্রণের জন্য demo admin panel.</p>
          <form className="login-form" onSubmit={login}>
            <label className="field">
              <span>Admin Password</span>
              <div className="password-input-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  placeholder="Enter admin password"
                  autoComplete="current-password"
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (loginError) setLoginError("");
                  }}
                />
                <button
                  className="password-toggle"
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  title={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((current) => !current)}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </label>

            {loginError && (
              <div className="login-error" role="alert">
                {loginError}
              </div>
            )}

            <button className="primary-action login-action" type="submit">
              <LockKeyhole size={18} />
              Login
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="admin-shell">
      <aside className={sidebarOpen ? "sidebar open" : "sidebar"}>
        <div className="sidebar-brand">
          <span>
            <GraduationCap size={26} />
          </span>
          <div>
            <strong>Admin Panel</strong>
            <small>Mallik International</small>
          </div>
        </div>
        <nav>
          {tabs.map(([id, label, Icon]) => (
            <button
              className={activeTab === id ? "active" : ""}
              key={id}
              type="button"
              onClick={() => {
                setActiveTab(id);
                setSidebarOpen(false);
              }}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>
      </aside>

      <section className="workspace">
        <header className="admin-header">
          <button className="icon-btn sidebar-toggle" type="button" onClick={() => setSidebarOpen((value) => !value)}>
            {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <div className="admin-header-title">
            <h1>{tabs.find(([id]) => id === activeTab)?.[1]}</h1>
          </div>
          <div className="header-actions">
            <div
              className={`autosave-indicator ${saveError ? "error" : isSaving ? "saving" : "saved"}`}
              role="status"
              aria-live="polite"
            >
              {isSaving ? (
                <LoaderCircle className="spin-icon" size={17} />
              ) : (
                <CheckCircle2 size={17} />
              )}
              <span>{saveError ? "Save failed" : isSaving ? "Saving..." : "Auto-saved"}</span>
            </div>
            <button
              className="logout-action"
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
            >
              Log Out
            </button>
</div>
        </header>

        {noticeDeleteIndex !== null && content.notices[noticeDeleteIndex] && (
          <div
            className="logout-confirm-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="notice-delete-confirm-title"
          >
            <div className="logout-confirm-card">
              <h2 id="notice-delete-confirm-title">Are you sure you want to delete this notice?</h2>
              <p>
                {content.notices[noticeDeleteIndex].title || "Untitled notice"}
              </p>
              <div className="logout-confirm-actions">
                <button
                  className="ghost-action"
                  type="button"
                  onClick={() => setNoticeDeleteIndex(null)}
                >
                  Cancel
                </button>
                <button
                  className="danger-action"
                  type="button"
                  onClick={() => {
                    const nextContent = clone(content);
                    nextContent.notices = (nextContent.notices || []).filter(
                      (_, itemIndex) => itemIndex !== noticeDeleteIndex
                    );
                    commitContent(nextContent);
                    setNoticeDeleteIndex(null);
                  }}
                >
                  <Trash2 size={17} />
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {downloadDeleteIndex !== null && content.downloads[downloadDeleteIndex] !== undefined && (
          <div
            className="logout-confirm-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="download-delete-confirm-title"
          >
            <div className="logout-confirm-card">
              <h2 id="download-delete-confirm-title">Are you sure you want to delete this download?</h2>
              <p>
                {content.downloads[downloadDeleteIndex]?.title ||
                  content.downloads[downloadDeleteIndex]?.fileName ||
                  "Untitled download"}
              </p>
              <div className="logout-confirm-actions">
                <button
                  className="ghost-action"
                  type="button"
                  onClick={() => setDownloadDeleteIndex(null)}
                >
                  Cancel
                </button>
                <button
                  className="danger-action"
                  type="button"
                  onClick={() => deleteDownload(downloadDeleteIndex)}
                >
                  <Trash2 size={17} />
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {showLogoutConfirm && (
          <div
            className="logout-confirm-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-confirm-title"
          >
            <div className="logout-confirm-card">
              <h2 id="logout-confirm-title">Are you sure to log out?</h2>
              <p>You will need to enter the admin password again to continue.</p>
              <div className="logout-confirm-actions">
                <button
                  className="ghost-action"
                  type="button"
                  onClick={() => setShowLogoutConfirm(false)}
                >
                  Cancel
                </button>
                <button
                  className="danger-action"
                  type="button"
                  onClick={() => {
                    sessionStorage.removeItem("mallik-admin-session");
                    setShowLogoutConfirm(false);
                    setLoggedIn(false);
                    setPassword("");
                  }}
                >
                  Log Out
                </button>
              </div>
            </div>
          </div>
        )}
{activeTab === "dashboard" && (
          <section className="panel-space">
            <div className="metric-grid">
              <StatCard label="মোট নোটিশ" value={content.notices.length} icon={Bell} />
              <StatCard label="Published" value={publishedNotices} icon={CheckCircle2} />
              <StatCard label="Downloads" value={content.downloads.length} icon={Download} />
              <StatCard label="Gallery Items" value={content.gallery.length} icon={GalleryHorizontalEnd} />
            </div>
            <div className="two-col">
              <article className="admin-card">
                <h2>Quick Preview</h2>
                <div className="preview-box">
                  <span>{content.institution.locationBn}</span>
                  <h3>{content.hero.titleBn}</h3>
                  <p>{content.hero.subtitleBn}</p>
                </div>
              </article>
              <article className="admin-card">
                <h2>Admin Notes</h2>
                <p>
                  এই panel BrightHospital Firebase-এর আলাদা Mallik School namespace ব্যবহার করছে।
                  পরিবর্তনগুলো Realtime Database-এ auto-save হয়।
                </p>
              </article>
            </div>
          </section>
        )}

        {activeTab === "institution" && (
          <section className="admin-card form-grid">
            <Field label="প্রতিষ্ঠানের নাম বাংলা" value={content.institution.nameBn} onChange={(value) => update(["institution", "nameBn"], value)} />
            <Field label="Institution name English" value={content.institution.nameEn} onChange={(value) => update(["institution", "nameEn"], value)} />
            <Field label="লোকেশন বাংলা" value={content.institution.locationBn} onChange={(value) => update(["institution", "locationBn"], value)} />
            <Field label="Location English" value={content.institution.locationEn} onChange={(value) => update(["institution", "locationEn"], value)} />
            <Field label="Email" value={content.institution.email} onChange={(value) => update(["institution", "email"], value)} />
            <Field label="Phone" value={content.institution.phone} onChange={(value) => update(["institution", "phone"], value)} />
          </section>
        )}

        {activeTab === "hero" && (
          <section className="panel-space">
            <article className="admin-card form-grid">
              <Field label="Hero title বাংলা" value={content.hero.titleBn} onChange={(value) => update(["hero", "titleBn"], value)} />
              <Field label="Hero title English" value={content.hero.titleEn} onChange={(value) => update(["hero", "titleEn"], value)} />
              <Field label="Subtitle বাংলা" textarea value={content.hero.subtitleBn} onChange={(value) => update(["hero", "subtitleBn"], value)} />
              <Field label="Subtitle English" textarea value={content.hero.subtitleEn} onChange={(value) => update(["hero", "subtitleEn"], value)} />
            </article>
            <article className="admin-card">
              <div className="section-title">
                <h2>Hero Stats</h2>
                <button className="ghost-action" type="button" onClick={() => {
                  const nextContent = clone(content);
                  nextContent.stats = [...nextContent.stats, { labelBn: "নতুন", labelEn: "New", value: 0, suffix: "" }];
                  commitContent(nextContent);
                }}>
                  <Plus size={17} />
                  Add
                </button>
              </div>
              <div className="table-list">
                {content.stats.map((stat, index) => (
                  <div className="inline-row" key={`${stat.labelBn}-${index}`}>
                    <input value={stat.labelBn} onChange={(event) => {
                      const next = clone(content.stats);
                      next[index].labelBn = event.target.value;
                      update(["stats"], next);
                    }} />
                    <input type="number" value={stat.value} onChange={(event) => {
                      const next = clone(content.stats);
                      next[index].value = Number(event.target.value);
                      update(["stats"], next);
                    }} />
                    <input value={stat.suffix} onChange={(event) => {
                      const next = clone(content.stats);
                      next[index].suffix = event.target.value;
                      update(["stats"], next);
                    }} />
                  </div>
                ))}
              </div>
            </article>
          </section>
        )}

        {activeTab === "notices" && (
          <section className="admin-card">
            <div className="section-title">
              <h2>নোটিশ ম্যানেজমেন্ট</h2>
              <button className="primary-action" type="button" onClick={addNotice}>
                <Plus size={17} />
                New Notice
              </button>
            </div>
            <div className="notice-editor">
              {content.notices.map((notice, index) => (
                <article
                  className="edit-item"
                  key={notice._adminId || index}
                  data-notice-id={notice._adminId || `notice-${index}`}
                >
                  <Field label="Title" value={notice.title} onChange={(value) => {
                    const next = clone(content.notices);
                    next[index].title = value;
                    update(["notices"], next);
                  }} />
                  <div className="mini-grid">
                    <Field label="Category" value={notice.category} onChange={(value) => {
                      const next = clone(content.notices);
                      next[index].category = value;
                      update(["notices"], next);
                    }} />
                    <Field label="Date" value={notice.date} onChange={(value) => {
                      const next = clone(content.notices);
                      next[index].date = value;
                      update(["notices"], next);
                    }} />
                  </div>
                  <div className="row-actions">
                    <button className="ghost-action" type="button" onClick={() => {
                      const nextContent = clone(content);
                      nextContent.notices[index].status =
                        nextContent.notices[index].status === "Published" ? "Draft" : "Published";
                      commitContent(nextContent);
                    }}>
                      <Eye size={17} />
                      {notice.status === "Published" ? "Unpublish" : "Publish"}
                    </button>
                    <button
                      className="danger-action"
                      type="button"
                      onClick={() => setNoticeDeleteIndex(index)}
                    >
                      <Trash2 size={17} />
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {activeTab === "admission" && (
          <section className="admin-card">
            <div className="section-title">
              <div>
                <h2>Downloads</h2>
                <p className="section-help">
                  Website থেকে ব্যবহারকারীরা যে file / image download করবে, সেগুলো এখানে upload করুন।
                </p>
              </div>
              <button className="ghost-action" type="button" onClick={addDownload}>
                <Plus size={17} />
                Add
              </button>
            </div>

            <div className="download-manager-list">
              {content.downloads.map((rawItem, index) => {
                const item = normalizeDownloadItem(rawItem);
                const uploadState = downloadUploadState[item._adminId] || {};
                const hasFile = Boolean(item.fileUrl);

                return (
                  <article
                    className="download-manager-row"
                    key={item._adminId}
                    data-download-row
                  >
                    <div className="download-manager-main">
                      <label className="download-title-field">
                        <span>Title</span>
                        <input
                          value={item.title}
                          placeholder="যেমন: ভর্তি নির্দেশিকা"
                          onChange={(event) => {
                            const next = [...content.downloads];
                            next[index] = {
                              ...item,
                              title: event.target.value,
                            };
                            update(["downloads"], next);
                          }}
                        />
                      </label>

                      <div className="download-file-area">
                        <label
                          className={`download-upload-action ${
                            uploadState.uploading ? "disabled" : ""
                          }`}
                        >
                          {uploadState.uploading ? (
                            <LoaderCircle className="spin-icon" size={18} />
                          ) : (
                            <UploadCloud size={18} />
                          )}
                          <span>
                            {uploadState.uploading
                              ? `Uploading ${uploadState.progress || 0}%`
                              : hasFile
                                ? "Replace File / Image"
                                : "Upload File / Image"}
                          </span>
                          <input
                            type="file"
                            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.webp"
                            disabled={uploadState.uploading}
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              uploadDownloadFile(index, file);
                              event.target.value = "";
                            }}
                          />
                        </label>

                        <div className="download-file-info">
                          {hasFile ? (
                            <>
                              <CheckCircle2 size={17} />
                              <div>
                                <strong>{item.fileName || "Uploaded file"}</strong>
                                <span>Ready on website</span>
                              </div>
                            </>
                          ) : (
                            <>
                              <Download size={17} />
                              <div>
                                <strong>No file uploaded yet</strong>
                                <span>PDF, Office file or image • max 15 MB</span>
                              </div>
                            </>
                          )}
                        </div>

                        {uploadState.error && (
                          <div className="download-upload-error">{uploadState.error}</div>
                        )}
                      </div>
                    </div>

                    <button
                      className="danger-action download-delete-action"
                      type="button"
                      aria-label="Delete download"
                      onClick={() => setDownloadDeleteIndex(index)}
                    >
                      <Trash2 size={17} />
                      <span>Delete</span>
                    </button>
                  </article>
                );
              })}

              {content.downloads.length === 0 && (
                <div className="download-empty-state">
                  এখনো কোনো download item নেই। <strong>Add</strong> চাপ দিয়ে নতুন item তৈরি করুন।
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === "leadership" && (
          <section className="admin-card form-grid">
            <Field label="অধ্যক্ষ title" value={content.leadership.principalTitle} onChange={(value) => update(["leadership", "principalTitle"], value)} />
            <Field label="সভাপতি title" value={content.leadership.chairmanTitle} onChange={(value) => update(["leadership", "chairmanTitle"], value)} />
            <Field label="অধ্যক্ষের বক্তব্য" textarea value={content.leadership.principalMessage} onChange={(value) => update(["leadership", "principalMessage"], value)} />
            <Field label="সভাপতির বক্তব্য" textarea value={content.leadership.chairmanMessage} onChange={(value) => update(["leadership", "chairmanMessage"], value)} />
          </section>
        )}

        {activeTab === "gallery" && (
          <section className="admin-card">
            <div className="section-title">
              <h2>Gallery & Media</h2>
              <button className="ghost-action" type="button" onClick={() => {
                  const nextContent = clone(content);
                  nextContent.gallery = [...nextContent.gallery, { title: "নতুন ছবি", status: "Draft" }];
                  commitContent(nextContent);
                }}>
                <ImagePlus size={17} />
                Add Item
              </button>
            </div>
            <div className="media-grid">
              {content.gallery.map((item, index) => (
                <article className="media-card" key={`${item.title}-${index}`}>
                  <div className="media-placeholder">
                    <UploadCloud size={24} />
                    <span>Image slot</span>
                  </div>
                  <input value={item.title} onChange={(event) => {
                    const next = clone(content.gallery);
                    next[index].title = event.target.value;
                    update(["gallery"], next);
                  }} />
                  <button className="ghost-action" type="button" onClick={() => {
                    const nextContent = clone(content);
                    nextContent.gallery[index].status =
                      nextContent.gallery[index].status === "Active" ? "Draft" : "Active";
                    commitContent(nextContent);
                  }}>
                    {item.status === "Active" ? "Deactivate" : "Activate"}
                  </button>
                </article>
              ))}
            </div>
          </section>
        )}

        {activeTab === "settings" && (
          <section className="admin-card">
            <h2>Publish Settings</h2>
            <p>
              এই admin panel থেকে website-এর পরিবর্তনশীল content update করা যায়।
              পরিবর্তনগুলো স্বয়ংক্রিয়ভাবে সংরক্ষণ হবে।
            </p>
            <div className="settings-actions">
<button className="danger-action" type="button" onClick={() => {
                const nextContent = normalizeNoticeAdminIds(initialContent);
                commitContent(nextContent);
              }}>
                <Trash2 size={18} />
                Reset Demo Data
              </button>
            </div>
          </section>
        )}
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
