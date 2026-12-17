"use client";
import { useState, useEffect } from "react";
import {
  BookOpen,
  Plus,
  Upload,
  Sparkles,
  Search,
  FileText,
  BrainCircuit,
  CheckCircle2,
  Loader2,
  MapPin,
  GraduationCap,
  ChevronRight,
  Eye,
  EyeOff,
  BarChart3,
  Layers,
  ArrowLeft,
  Image as ImageIcon,
  X,
  Copy,
  Check,
} from "lucide-react";
import { supabase } from "../lib/supabase";

const TERMS_BY_BOARD = {
  CBSE: ["Midterm 1", "Term 1", "Midterm 2", "Term 2", "Pre-Board"],
  ICSE: ["Term 1", "Term 2", "Term 3", "Prelims"],
  "State Board": ["Unit Test 1", "Semester 1", "Unit Test 2", "Semester 2", "Prelims"],
  "IB / IGCSE": ["Term 1", "Term 2", "Term 3", "Mock Exam"],
};

export default function PaperVaultApp() {
  const [schools, setSchools] = useState([]);
  const [papers, setPapers] = useState([]);
  const [dbLoading, setDbLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("browse");
  const [search, setSearch] = useState("");
  const [selectedSchool, setSelectedSchool] = useState(null);
  const [selectedPaper, setSelectedPaper] = useState(null);
  const [subjectFilter, setSubjectFilter] = useState("All");
  const [copiedId, setCopiedId] = useState(null);

  // Add School Form
  const [newSchoolName, setNewSchoolName] = useState("");
  const [newSchoolCity, setNewSchoolCity] = useState("");
  const [newSchoolBoard, setNewSchoolBoard] = useState("CBSE");

  // Upload Paper Form
  const [uploadSchoolId, setUploadSchoolId] = useState("");
  const [grade, setGrade] = useState("10");
  const [subject, setSubject] = useState("");
  const [term, setTerm] = useState("Term 1");
  const [paperText, setPaperText] = useState("");
  const [imageFiles, setImageFiles] = useState([]);
  const [loading, setLoading] = useState(false);

  // Predictor State
  const [prediction, setPrediction] = useState(null);
  const [predicting, setPredicting] = useState(false);
  const [showPredAnswers, setShowPredAnswers] = useState(false);

  // Load schools & papers from Supabase (with localStorage fallback)
  useEffect(() => {
    async function loadData() {
      setDbLoading(true);
      try {
        if (supabase) {
          const [{ data: dbSchools, error: sErr }, { data: dbPapers, error: pErr }] =
            await Promise.all([
              supabase.from("schools").select("*").order("created_at", { ascending: false }),
              supabase.from("papers").select("*").order("created_at", { ascending: false }),
            ]);

          if (!sErr && !pErr && dbSchools && dbPapers) {
            setSchools(dbSchools);
            setPapers(
              dbPapers.map((p) => ({
                id: p.id,
                schoolId: p.school_id,
                schoolName: p.school_name,
                board: p.board,
                term: p.term,
                grade: p.grade,
                subject: p.subject,
                examTitle: p.exam_title,
                extractedRawText: p.extracted_raw_text,
                questions: p.questions || [],
                createdAt: p.created_at
                  ? new Date(p.created_at).toLocaleDateString()
                  : new Date().toLocaleDateString(),
              }))
            );
            setDbLoading(false);
            return;
          }
        }
      } catch (err) {
        console.error("Supabase load fallback:", err);
      }
      const savedSchools = JSON.parse(localStorage.getItem("pv_schools") || "[]");
      const savedPapers = JSON.parse(localStorage.getItem("pv_papers") || "[]");
      setSchools(savedSchools);
      setPapers(savedPapers);
      setDbLoading(false);
    }
    loadData();
  }, []);

  const uploadSchool = schools.find((s) => s.id === uploadSchoolId) || selectedSchool;
  const activeBoard = uploadSchool?.board || "CBSE";
  const termOptions = TERMS_BY_BOARD[activeBoard] || TERMS_BY_BOARD.CBSE;

  useEffect(() => {
    if (!termOptions.includes(term)) {
      setTerm(termOptions[0]);
    }
  }, [activeBoard, term, termOptions]);

  const handleAddSchool = async (e) => {
    e.preventDefault();
    if (!newSchoolName.trim() || !newSchoolCity.trim()) return;
    const school = {
      id: Date.now().toString(),
      name: newSchoolName.trim(),
      city: newSchoolCity.trim(),
      board: newSchoolBoard,
    };

    const updated = [school, ...schools];
    setSchools(updated);
    localStorage.setItem("pv_schools", JSON.stringify(updated));

    if (supabase) {
      const { error } = await supabase.from("schools").insert([school]);
      if (error) console.error("Supabase school insert error:", error);
    }

    setNewSchoolName("");
    setNewSchoolCity("");
    setUploadSchoolId(school.id);
    setSelectedSchool(school);
    setActiveTab("browse");
  };

  const handleFilesChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const newItems = files.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setImageFiles((prev) => [...prev, ...newItems]);
    e.target.value = "";
  };

  const removeImage = (index) => {
    setImageFiles((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const enhanceAndConvertToBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new window.Image();
        img.onload = () => {
          const maxDim = 1200;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.filter = "contrast(1.15) brightness(1.05)";
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
          resolve({
            base64: dataUrl.split(",")[1],
            mimeType: "image/jpeg",
          });
        };
        img.onerror = reject;
        img.src = ev.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleUploadPaper = async (e) => {
    e.preventDefault();
    const school = schools.find((s) => s.id === uploadSchoolId);
    if (!school || !subject.trim() || (!paperText.trim() && imageFiles.length === 0)) return;

    setLoading(true);
    try {
      const images = await Promise.all(
        imageFiles.map((item) => enhanceAndConvertToBase64(item.file))
      );

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "solve",
          board: school.board || "CBSE",
          term,
          schoolName: school.name,
          grade,
          subject,
          paperText,
          images,
        }),
      });

      const data = await res.json();
      if (data.error) throw new Error(data.error);

      const newPaper = {
        id: Date.now().toString(),
        schoolId: school.id,
        schoolName: school.name,
        board: school.board || "CBSE",
        term: data.term || term,
        grade,
        subject: subject.trim(),
        examTitle: data.examTitle || `${term} — ${subject} Exam`,
        extractedRawText: data.extractedRawText || "",
        questions: data.questions || [],
        createdAt: new Date().toLocaleDateString(),
      };

      const updated = [newPaper, ...papers];
      setPapers(updated);
      localStorage.setItem("pv_papers", JSON.stringify(updated));

      if (supabase) {
        const { error } = await supabase.from("papers").insert([
          {
            id: newPaper.id,
            school_id: newPaper.schoolId,
            school_name: newPaper.schoolName,
            board: newPaper.board,
            term: newPaper.term,
            grade: newPaper.grade,
            subject: newPaper.subject,
            exam_title: newPaper.examTitle,
            extracted_raw_text: newPaper.extractedRawText,
            questions: newPaper.questions,
          },
        ]);
        if (error) console.error("Supabase paper insert error:", error);
      }

      setPaperText("");
      imageFiles.forEach((item) => URL.revokeObjectURL(item.preview));
      setImageFiles([]);
      setSelectedSchool(school);
      setSelectedPaper(newPaper);
      setSubjectFilter("All");
      setActiveTab("browse");
    } catch (err) {
      alert("Error generating answer bank: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyText = (paper) => {
    const textToCopy =
      paper.extractedRawText ||
      paper.questions
        .map((q) => `Q${q.qNum} (${q.marks} Marks): ${q.questionText}`)
        .join("\n\n");
    navigator.clipboard.writeText(textToCopy);
    setCopiedId(paper.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handlePredictPaper = async (school, filteredSchoolPapers) => {
    setPredicting(true);
    setPrediction(null);
    setShowPredAnswers(false);
    try {
      const targetSubject = filteredSchoolPapers[0]?.subject || "General";
      const targetGrade = filteredSchoolPapers[0]?.grade || "10";
      const targetTerm = filteredSchoolPapers[0]?.term || term;
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "predict",
          board: school.board || "CBSE",
          term: targetTerm,
          schoolName: school.name,
          grade: targetGrade,
          subject: targetSubject,
          pastPapers: filteredSchoolPapers,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setPrediction(data);
    } catch (err) {
      alert("Prediction error: " + err.message);
    } finally {
      setPredicting(false);
    }
  };

  const filteredSchools = schools.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.city.toLowerCase().includes(search.toLowerCase())
  );

  const allSchoolPapers = selectedSchool
    ? papers.filter((p) => p.schoolId === selectedSchool.id)
    : [];

  const uniqueSubjects = ["All", ...new Set(allSchoolPapers.map((p) => p.subject))];

  const visibleSchoolPapers =
    subjectFilter === "All"
      ? allSchoolPapers
      : allSchoolPapers.filter((p) => p.subject === subjectFilter);

  const topicCounts = {};
  visibleSchoolPapers.forEach((p) => {
    p.questions?.forEach((q) => {
      const t = q.topic || "General";
      topicCounts[t] = (topicCounts[t] || 0) + (Number(q.marks) || 1);
    });
  });
  const totalTopicMarks = Object.values(topicCounts).reduce((a, b) => a + b, 0);
  const topTopics = Object.entries(topicCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-gradient-to-b from-indigo-600/15 via-purple-600/5 to-transparent blur-3xl" />

      {/* Navbar */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#070b14]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div
            onClick={() => {
              setSelectedSchool(null);
              setSelectedPaper(null);
              setPrediction(null);
              setActiveTab("browse");
            }}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2.5 rounded-xl shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
                  PaperVault AI
                </h1>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Live
                </span>
              </div>
              <p className="text-xs text-slate-400">School Exam Archive & AI Predictor</p>
            </div>
          </div>

          <nav className="flex items-center gap-2 bg-white/5 p-1 rounded-xl border border-white/10">
            <button
              onClick={() => setActiveTab("browse")}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                activeTab === "browse"
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              Schools
            </button>
            <button
              onClick={() => setActiveTab("add-school")}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 transition ${
                activeTab === "add-school"
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              <Plus className="w-4 h-4" /> Add School
            </button>
            <button
              onClick={() => setActiveTab("upload")}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 transition ${
                activeTab === "upload"
                  ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/30"
                  : "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
              }`}
            >
              <Upload className="w-4 h-4" /> Upload Paper
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 flex-1 relative z-10">
        {dbLoading && activeTab === "browse" && (
          <div className="flex items-center justify-center py-20 text-slate-400 text-sm gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-400" /> Loading PaperVault archive...
          </div>
        )}

        {/* ADD SCHOOL TAB */}
        {activeTab === "add-school" && (
          <div className="max-w-md mx-auto bg-slate-900/70 backdrop-blur-xl border border-white/10 rounded-3xl p-7 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center mb-4">
              <GraduationCap className="w-6 h-6 text-indigo-400" />
            </div>
            <h2 className="text-2xl font-bold mb-1">Register Your School</h2>
            <p className="text-sm text-slate-400 mb-6">
              Create a dedicated vault so students from your school can share past papers and unlock AI predictions.
            </p>
            <form onSubmit={handleAddSchool} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  School Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. St. Xavier's High School"
                  value={newSchoolName}
                  onChange={(e) => setNewSchoolName(e.target.value)}
                  className="w-full bg-slate-950/80 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 transition"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pune"
                    value={newSchoolCity}
                    onChange={(e) => setNewSchoolCity(e.target.value)}
                    className="w-full bg-slate-950/80 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Board
                  </label>
                  <select
                    value={newSchoolBoard}
                    onChange={(e) => setNewSchoolBoard(e.target.value)}
                    className="w-full bg-slate-950/80 border border-white/10 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:border-indigo-500 transition"
                  >
                    <option value="CBSE">CBSE</option>
                    <option value="ICSE">ICSE / ISC</option>
                    <option value="State Board">State Board</option>
                    <option value="IB / IGCSE">IB / IGCSE</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold py-3 rounded-xl shadow-lg shadow-indigo-600/25 transition mt-2"
              >
                Create School Vault
              </button>
            </form>
          </div>
        )}

        {/* UPLOAD PAPER TAB */}
        {activeTab === "upload" && (
          <div className="max-w-2xl mx-auto bg-slate-900/70 backdrop-blur-xl border border-white/10 rounded-3xl p-7 shadow-2xl">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/30">
                <Sparkles className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Upload Exam Paper (Multi-Page)</h2>
                <p className="text-xs text-slate-400">
                  Add multiple photos — AI ignores backgrounds/edges, extracts all clean text, and solves every question.
                </p>
              </div>
            </div>

            {schools.length === 0 ? (
              <div className="text-center py-10 mt-4 bg-slate-950/60 rounded-2xl border border-white/10">
                <p className="text-slate-300 text-sm mb-4">No schools in the directory yet! Add your school first.</p>
                <button
                  onClick={() => setActiveTab("add-school")}
                  className="bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 rounded-xl text-sm font-semibold transition"
                >
                  + Add Your School
                </button>
              </div>
            ) : (
              <form onSubmit={handleUploadPaper} className="space-y-5 mt-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                      School
                    </label>
                    <select
                      required
                      value={uploadSchoolId}
                      onChange={(e) => setUploadSchoolId(e.target.value)}
                      className="w-full bg-slate-950/80 border border-white/10 rounded-xl px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="">Select school...</option>
                      {schools.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.city} • {s.board || "CBSE"})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                      Term ({activeBoard})
                    </label>
                    <select
                      value={term}
                      onChange={(e) => setTerm(e.target.value)}
                      className="w-full bg-slate-950/80 border border-white/10 rounded-xl px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                    >
                      {termOptions.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                      Class / Grade
                    </label>
                    <input
                      type="text"
                      required
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      placeholder="e.g. 10 or 12"
                      className="w-full bg-slate-950/80 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                      Subject
                    </label>
                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="e.g. Physical Education"
                      className="w-full bg-slate-950/80 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Option A: Upload Multiple Photos ({imageFiles.length} added)
                  </label>
                  <label className="flex flex-col items-center justify-center w-full py-6 border-2 border-dashed border-white/15 hover:border-emerald-500/50 rounded-2xl bg-slate-950/60 cursor-pointer transition">
                    <ImageIcon className="w-7 h-7 text-emerald-400 mb-1.5" />
                    <span className="text-sm font-medium text-slate-200">
                      Click to add exam page photos (multiple allowed)
                    </span>
                    <span className="text-xs text-slate-500 mt-0.5">
                      Auto-enhanced for crisp text extraction • Backgrounds ignored by AI
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleFilesChange}
                      className="hidden"
                    />
                  </label>

                  {imageFiles.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mt-3">
                      {imageFiles.map((item, idx) => (
                        <div key={idx} className="relative group rounded-xl overflow-hidden border border-white/15 bg-slate-950">
                          <img
                            src={item.preview}
                            alt={`Page ${idx + 1}`}
                            className="h-24 w-full object-cover"
                          />
                          <span className="absolute bottom-1 left-1 text-[10px] font-bold bg-black/75 text-white px-1.5 py-0.5 rounded">
                            Page {idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeImage(idx)}
                            className="absolute top-1 right-1 bg-red-600 hover:bg-red-500 text-white p-1 rounded-full shadow"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Option B: Or Paste Question Paper Text
                  </label>
                  <textarea
                    rows={4}
                    value={paperText}
                    onChange={(e) => setPaperText(e.target.value)}
                    placeholder="Paste extra questions or the full paper text here..."
                    className="w-full bg-slate-950/80 border border-white/10 rounded-2xl p-4 text-sm focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 disabled:opacity-50 text-white font-semibold py-3.5 rounded-xl shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" /> Reading {imageFiles.length || ""} page(s) & building Answer Bank...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" /> Extract Text & Generate AI Answer Bank
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        )}

        {/* BROWSE SCHOOLS DIRECTORY */}
        {!dbLoading && activeTab === "browse" && !selectedSchool && (
          <div>
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950/90 via-slate-900 to-purple-950/60 border border-white/10 p-8 sm:p-10 mb-8 shadow-2xl">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold mb-4">
                  <Sparkles className="w-3.5 h-3.5" /> Crowdsourced Exam Intelligence
                </div>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-3">
                  Never Walk Into Your School Exam Blind Again.
                </h2>
                <p className="text-slate-300 text-sm sm:text-base mb-6 leading-relaxed">
                  Find past question papers from your exact school, study instant AI-generated step-by-step Answer Banks, and generate predicted mock exams tailored to your teachers&apos; pattern.
                </p>

                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                    <input
                      type="text"
                      placeholder="Search your school name or city..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="w-full bg-slate-950/90 border border-white/15 rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 transition"
                    />
                  </div>
                  <button
                    onClick={() => setActiveTab("add-school")}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-3 rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 transition shrink-0"
                  >
                    <Plus className="w-4 h-4" /> Add Your School
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-6 mt-8 pt-6 border-t border-white/10 text-xs text-slate-400">
                <div>
                  <span className="text-white font-bold text-base mr-1.5">{schools.length}</span> Schools Registered
                </div>
                <div>
                  <span className="text-white font-bold text-base mr-1.5">{papers.length}</span> Papers Archived
                </div>
                <div>
                  <span className="text-emerald-400 font-bold text-base mr-1.5">
                    {papers.reduce((sum, p) => sum + (p.questions?.length || 0), 0)}
                  </span>
                  AI Solutions Generated
                </div>
              </div>
            </div>

            {schools.length === 0 ? (
              <div className="text-center py-16 bg-slate-900/40 border border-dashed border-white/15 rounded-3xl">
                <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="w-7 h-7 text-indigo-400" />
                </div>
                <h3 className="text-xl font-bold mb-1">Start Your School&apos;s Vault</h3>
                <p className="text-sm text-slate-400 max-w-md mx-auto mb-6">
                  Be the first student to register your school and upload a past paper so AI can generate the Answer Bank!
                </p>
                <button
                  onClick={() => setActiveTab("add-school")}
                  className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white px-6 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2 shadow-lg shadow-indigo-600/25 transition"
                >
                  <Plus className="w-4 h-4" /> Register First School
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredSchools.map((school) => {
                  const count = papers.filter((p) => p.schoolId === school.id).length;
                  return (
                    <div
                      key={school.id}
                      onClick={() => {
                        setSelectedSchool(school);
                        setSelectedPaper(null);
                        setPrediction(null);
                        setSubjectFilter("All");
                      }}
                      className="group bg-slate-900/70 hover:bg-slate-900 border border-white/10 hover:border-indigo-500/50 p-6 rounded-2xl cursor-pointer transition-all hover:-translate-y-0.5 shadow-lg"
                    >
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-white/5 text-slate-300 border border-white/10">
                          {school.board || "CBSE"}
                        </span>
                        <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition" />
                      </div>
                      <h3 className="font-bold text-lg text-white group-hover:text-indigo-300 transition mb-1">
                        {school.name}
                      </h3>
                      <p className="text-xs text-slate-400 flex items-center gap-1 mb-5">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" /> {school.city}
                      </p>
                      <div className="pt-4 border-t border-white/5 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
                          <FileText className="w-3.5 h-3.5" /> {count} {count === 1 ? "Paper" : "Papers"} Solved
                        </span>
                        <span className="text-xs text-slate-500 group-hover:text-slate-300">Open Vault →</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SELECTED SCHOOL WORKSPACE */}
        {!dbLoading && activeTab === "browse" && selectedSchool && (
          <div>
            <button
              onClick={() => {
                setSelectedSchool(null);
                setSelectedPaper(null);
                setPrediction(null);
              }}
              className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white mb-5 transition"
            >
              <ArrowLeft className="w-4 h-4" /> Back to School Directory
            </button>

            <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/50 border border-white/10 rounded-3xl p-6 sm:p-7 mb-6 flex flex-wrap items-center justify-between gap-4 shadow-xl">
              <div>
                <div className="flex items-center gap-2.5 mb-1">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    {selectedSchool.board || "CBSE"}
                  </span>
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {selectedSchool.city}
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white">{selectedSchool.name}</h2>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => {
                    setUploadSchoolId(selectedSchool.id);
                    setActiveTab("upload");
                  }}
                  className="bg-white/10 hover:bg-white/15 border border-white/10 px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition"
                >
                  <Upload className="w-4 h-4 text-emerald-400" /> Upload Paper
                </button>
                {visibleSchoolPapers.length > 0 && (
                  <button
                    onClick={() => handlePredictPaper(selectedSchool, visibleSchoolPapers)}
                    disabled={predicting}
                    className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition"
                  >
                    {predicting ? <Loader2 className="w-4 h-4 animate-spin" /> : <BrainCircuit className="w-4 h-4" />}
                    Predict 80-Mark Paper
                  </button>
                )}
              </div>
            </div>

            {allSchoolPapers.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
                <div className="lg:col-span-2 bg-slate-900/60 border border-white/10 rounded-2xl p-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mr-2 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" /> Subjects:
                  </span>
                  {uniqueSubjects.map((subj) => (
                    <button
                      key={subj}
                      onClick={() => {
                        setSubjectFilter(subj);
                        setSelectedPaper(null);
                      }}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                        subjectFilter === subj
                          ? "bg-indigo-600 text-white"
                          : "bg-white/5 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      {subj}
                    </button>
                  ))}
                </div>

                {topTopics.length > 0 && (
                  <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-indigo-300 mb-2.5 flex items-center gap-1.5">
                      <BarChart3 className="w-3.5 h-3.5" /> Chapter Weightage ({topTopics.length})
                    </div>
                    <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                      {topTopics.map(([topic, marks]) => {
                        const pct = Math.round((marks / totalTopicMarks) * 100);
                        return (
                          <div key={topic}>
                            <div className="flex justify-between text-[11px] text-slate-300 mb-0.5">
                              <span className="truncate pr-2">{topic}</span>
                              <span className="text-indigo-400 font-semibold">{pct}%</span>
                            </div>
                            <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {prediction && (
              <div className="bg-gradient-to-b from-indigo-950/50 to-slate-900/90 border border-indigo-500/40 rounded-3xl p-6 sm:p-7 mb-8 shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-indigo-500/20 border border-indigo-400/30">
                      <BrainCircuit className="w-5 h-5 text-indigo-300" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white">
                        AI Predicted Mock Paper ({prediction.totalMarks || 80} Marks)
                      </h3>
                      <p className="text-xs text-indigo-300">
                        {selectedSchool.board || "CBSE"} • {prediction.term || term} • Generated from {selectedSchool.name}&apos;s past paper DNA
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowPredAnswers(!showPredAnswers)}
                    className="inline-flex items-center gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 rounded-xl font-semibold transition"
                  >
                    {showPredAnswers ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {showPredAnswers ? "Hide Answer Key" : "Reveal Answer Key"}
                  </button>
                </div>

                <div className="text-sm text-slate-200 mb-5 bg-slate-950/70 p-4 rounded-2xl border border-white/10">
                  <span className="text-indigo-400 font-bold">Faculty Pattern Analysis: </span>
                  {prediction.patternSummary}
                </div>

                {prediction.chapterWeightage?.length > 0 && (
                  <div className="mb-5 bg-slate-950/60 border border-white/10 rounded-2xl p-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-indigo-300 mb-3">
                      Predicted Chapter Weightage ({prediction.chapterWeightage.length} Chapters)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {prediction.chapterWeightage.map((cw, idx) => (
                        <div key={idx}>
                          <div className="flex justify-between text-xs text-slate-200 mb-1">
                            <span className="truncate pr-2">{cw.chapter}</span>
                            <span className="text-indigo-400 font-semibold">{cw.weightagePercent}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                              style={{ width: `${cw.weightagePercent}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  {prediction.predictedQuestions?.map((q, idx) => (
                    <div key={idx} className="bg-slate-950/80 border border-white/10 rounded-2xl p-4">
                      <div className="flex justify-between text-xs text-indigo-300 font-semibold mb-1.5">
                        <span>
                          {q.section ? `${q.section} • ` : ""}Q{q.qNum} • {q.topic}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-indigo-500/15">[{q.marks} Marks]</span>
                      </div>
                      <p className="text-sm font-medium text-white">{q.questionText}</p>
                      {showPredAnswers && (
                        <div className="mt-3 pt-3 border-t border-white/10 text-sm text-emerald-300 whitespace-pre-line">
                          <span className="font-bold">Answer Key: </span>{q.answer}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {visibleSchoolPapers.length === 0 ? (
              <div className="text-center py-14 bg-slate-900/40 border border-dashed border-white/15 rounded-3xl">
                <p className="text-slate-400 text-sm mb-4">No papers uploaded for {selectedSchool.name} yet.</p>
                <button
                  onClick={() => {
                    setUploadSchoolId(selectedSchool.id);
                    setActiveTab("upload");
                  }}
                  className="bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 rounded-xl text-sm font-semibold transition"
                >
                  + Upload First Question Paper
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-4 space-y-3">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
                    Solved Papers ({visibleSchoolPapers.length})
                  </h3>
                  {visibleSchoolPapers.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => setSelectedPaper(p)}
                      className={`p-4 rounded-2xl border cursor-pointer transition ${
                        selectedPaper?.id === p.id
                          ? "bg-indigo-600/20 border-indigo-500 shadow-lg shadow-indigo-600/10"
                          : "bg-slate-900/70 border-white/10 hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-indigo-400">
                          Class {p.grade}{p.term ? ` • ${p.term}` : ""}
                        </span>
                        <span className="text-[11px] text-slate-500">{p.createdAt}</span>
                      </div>
                      <div className="font-bold text-white text-base">{p.subject}</div>
                      <div className="text-xs text-slate-400 mt-1">
                        {p.examTitle} • {p.questions?.length || 0} Questions Solved
                      </div>
                    </div>
                  ))}
                </div>

                <div className="lg:col-span-8">
                  {selectedPaper ? (
                    <div className="bg-slate-900/80 border border-white/10 rounded-3xl p-6 sm:p-7 shadow-xl">
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-5 border-b border-white/10">
                        <div>
                          <h3 className="text-xl font-extrabold text-white">
                            {selectedPaper.subject} — AI Answer Bank
                          </h3>
                          <p className="text-xs text-slate-400 mt-0.5">
                            Class {selectedPaper.grade}{selectedPaper.term ? ` • ${selectedPaper.term}` : ""} • {selectedPaper.examTitle}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleCopyText(selectedPaper)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/10 hover:bg-white/15 border border-white/10 px-3 py-1.5 rounded-full transition"
                          >
                            {copiedId === selectedPaper.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied!
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" /> Copy All Questions
                              </>
                            )}
                          </button>
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-3 py-1.5 rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Step-by-Step
                          </span>
                        </div>
                      </div>

                      <div className="space-y-4">
                        {selectedPaper.questions?.map((q, i) => (
                          <div key={i} className="bg-slate-950/90 border border-white/10 rounded-2xl p-5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold mb-2">
                              <span className="text-indigo-400">
                                Q{q.qNum} • {q.topic}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-md bg-white/5 text-slate-300">
                                {q.marks} Marks
                              </span>
                            </div>
                            <p className="text-sm sm:text-base font-semibold text-white mb-3.5 leading-relaxed">
                              {q.questionText}
                            </p>
                            <div className="bg-slate-900 border-l-4 border-emerald-500 p-4 rounded-r-xl text-sm text-slate-200 whitespace-pre-line leading-relaxed">
                              {q.answer}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="h-72 flex flex-col items-center justify-center bg-slate-900/30 border border-dashed border-white/15 rounded-3xl p-8 text-center">
                      <FileText className="w-8 h-8 text-slate-600 mb-2" />
                      <p className="text-slate-400 text-sm font-medium">
                        Select any paper on the left to open its AI Answer Bank
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
