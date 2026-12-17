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

const TERMS_BY_BOARD = {
  CBSE: ["Midterm 1", "Term 1", "Midterm 2", "Term 2", "Pre-Board"],
  ICSE: ["Term 1", "Term 2", "Term 3", "Prelims"],
  "State Board": ["Unit Test 1", "Semester 1", "Unit Test 2", "Semester 2", "Prelims"],
  "IB / IGCSE": ["Term 1", "Term 2", "Term 3", "Mock Exam"],
};

export default function PaperVaultApp() {
  const [schools, setSchools] = useState([]);
  const [papers, setPapers] = useState([]);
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

  // Upload Paper Form (supports multiple photos + term!)
  const [uploadSchoolId, setUploadSchoolId] = useState("");
  const [grade, setGrade] = useState("10");
  const [subject, setSubject] = useState("");
  const [term, setTerm] = useState("Term 1");
  const [paperText, setPaperText] = useState("");
  const [imageFiles, setImageFiles] = useState([]); // Array of { file, preview }
  const [loading, setLoading] = useState(false);

  // Predictor State
  const [prediction, setPrediction] = useState(null);
  const [predicting, setPredicting] = useState(false);
  const [showPredAnswers, setShowPredAnswers] = useState(false);

  useEffect(() => {
    const savedSchools = JSON.parse(localStorage.getItem("pv_schools") || "[]");
    const savedPapers = JSON.parse(localStorage.getItem("pv_papers") || "[]");
    setSchools(savedSchools);
    setPapers(savedPapers);
  }, []);

  const saveSchools = (updated) => {
    setSchools(updated);
    localStorage.setItem("pv_schools", JSON.stringify(updated));
  };

  const savePapers = (updated) => {
    setPapers(updated);
    localStorage.setItem("pv_papers", JSON.stringify(updated));
  };

  // Auto-update term options when selected upload school changes
  const uploadSchool = schools.find((s) => s.id === uploadSchoolId) || selectedSchool;
  const activeBoard = uploadSchool?.board || "CBSE";
  const termOptions = TERMS_BY_BOARD[activeBoard] || TERMS_BY_BOARD.CBSE;

  useEffect(() => {
    if (!termOptions.includes(term)) {
      setTerm(termOptions[0]);
    }
  }, [activeBoard, term, termOptions]);

  const handleAddSchool = (e) => {
    e.preventDefault();
    if (!newSchoolName.trim() || !newSchoolCity.trim()) return;
    const school = {
      id: Date.now().toString(),
      name: newSchoolName.trim(),
      city: newSchoolCity.trim(),
      board: newSchoolBoard,
    };
    const updated = [...schools, school];
    saveSchools(updated);
    setNewSchoolName("");
    setNewSchoolCity("");
    setUploadSchoolId(school.id);
    setSelectedSchool(school);
    setActiveTab("browse");
  };

  // Add multiple photos to the queue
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

  // Auto-enhance & compress photo (sharper text for OCR, faster upload)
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
      savePapers(updated);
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
  // Shows ALL chapters found (up to 12) instead of cutting off at 4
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
                  Beta
                </span>
              </div>
              <p className="text-xs text-slate-400">School Exam Archive & AI Predictor</p>
            </div>
          </div>

          <nav className="flex items-center gap-2 bg-white/5 p-1 rounded-xl border border-white/10">
            <button
              onClick={() => setActiveTab("browse")}
              className
