"use client";
import { useState, useEffect } from "react";
import { BookOpen, Plus, Upload, Sparkles, Search, FileText, BrainCircuit, CheckCircle2, Loader2 } from "lucide-react";

export default function PaperVaultApp() {
  const [schools, setSchools] = useState([]);
  const [papers, setPapers] = useState([]);
  const [activeTab, setActiveTab] = useState("browse");
  const [search, setSearch] = useState("");
  const [selectedSchool, setSelectedSchool] = useState(null);
  const [selectedPaper, setSelectedPaper] = useState(null);

  // Add School Form
  const [newSchoolName, setNewSchoolName] = useState("");
  const [newSchoolCity, setNewSchoolCity] = useState("");

  // Upload Paper Form
  const [uploadSchoolId, setUploadSchoolId] = useState("");
  const [grade, setGrade] = useState("10");
  const [subject, setSubject] = useState("");
  const [paperText, setPaperText] = useState("");
  const [imageFile, setImageFile] = useState(null);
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

  const handleAddSchool = (e) => {
    e.preventDefault();
    if (!newSchoolName.trim() || !newSchoolCity.trim()) return;
    const school = {
      id: Date.now().toString(),
      name: newSchoolName.trim(),
      city: newSchoolCity.trim(),
    };
    const updated = [...schools, school];
    saveSchools(updated);
    setNewSchoolName("");
    setNewSchoolCity("");
    setUploadSchoolId(school.id);
    setSelectedSchool(school);
    setActiveTab("browse");
  };

  const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = reject;
    });

  const handleUploadPaper = async (e) => {
    e.preventDefault();
    const school = schools.find((s) => s.id === uploadSchoolId);
    if (!school || !subject.trim() || (!paperText.trim() && !imageFile)) return;

    setLoading(true);
    try {
      let imageBase64 = null;
      let mimeType = null;
      if (imageFile) {
        imageBase64 = await fileToBase64(imageFile);
        mimeType = imageFile.type;
      }

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "solve",
          schoolName: school.name,
          grade,
          subject,
          paperText,
          imageBase64,
          mimeType,
        }),
      });

      const data = await res.json();
      if (data.error) throw new Error(data.error);

      const newPaper = {
        id: Date.now().toString(),
        schoolId: school.id,
        schoolName: school.name,
        grade,
        subject: subject.trim(),
        examTitle: data.examTitle || `${subject} Exam`,
        questions: data.questions || [],
        createdAt: new Date().toLocaleDateString(),
      };

      const updated = [newPaper, ...papers];
      savePapers(updated);
      setPaperText("");
      setImageFile(null);
      setSelectedSchool(school);
      setSelectedPaper(newPaper);
      setActiveTab("browse");
    } catch (err) {
      alert("Error generating answer bank: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePredictPaper = async (school, schoolPapers) => {
    setPredicting(true);
    setPrediction(null);
    try {
      const targetSubject = schoolPapers[0]?.subject || "General";
      const targetGrade = schoolPapers[0]?.grade || "10";
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "predict",
          schoolName: school.name,
          grade: targetGrade,
          subject: targetSubject,
          pastPapers: schoolPapers,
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

  const schoolPapers = selectedSchool
    ? papers.filter((p) => p.schoolId === selectedSchool.id)
    : [];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div
            onClick={() => {
              setSelectedSchool(null);
              setSelectedPaper(null);
              setActiveTab("browse");
            }}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <div className="bg-indigo-600 p-2 rounded-xl">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight text-white">PaperVault AI</h1>
              <p className="text-xs text-slate-400">Crowdsourced School Papers & AI Answer Banks</p>
            </div>
          </div>

          <nav className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("browse")}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                activeTab === "browse" ? "bg-indigo-600 text-white" : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              Browse Schools
            </button>
            <button
              onClick={() => setActiveTab("add-school")}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 transition ${
                activeTab === "add-school" ? "bg-indigo-600 text-white" : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              <Plus className="w-4 h-4" /> Add School
            </button>
            <button
              onClick={() => setActiveTab("upload")}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 transition ${
                activeTab === "upload" ? "bg-emerald-600 text-white" : "bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/30"
              }`}
            >
              <Upload className="w-4 h-4" /> Upload Paper
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 py-8 flex-1">
        {/* ADD SCHOOL TAB */}
        {activeTab === "add-school" && (
          <div className="max-w-md mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-1">Add Your School</h2>
            <p className="text-sm text-slate-400 mb-5">Create a dedicated archive for your school&apos;s question papers.</p>
            <form onSubmit={handleAddSchool} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">School Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Delhi Public School"
                  value={newSchoolName}
                  onChange={(e) => setNewSchoolName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">City / Location</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pune"
                  value={newSchoolCity}
                  onChange={(e) => setNewSchoolCity(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2.5 rounded-xl transition"
              >
                Create School Vault
              </button>
            </form>
          </div>
        )}

        {/* UPLOAD PAPER TAB */}
        {activeTab === "upload" && (
          <div className="max-w-2xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-5 h-5 text-emerald-400" />
              <h2 className="text-xl font-bold">Upload Paper & Auto-Generate Answer Bank</h2>
            </div>
            <p className="text-sm text-slate-400 mb-6">
              Upload a photo of your question paper or paste the questions. AI will extract every question and build a step-by-step Answer Bank.
            </p>

            {schools.length === 0 ? (
              <div className="text-center py-8 bg-slate-950 rounded-xl border border-slate-800">
                <p className="text-slate-300 mb-3">No schools added yet! Add your school first.</p>
                <button
                  onClick={() => setActiveTab("add-school")}
                  className="bg-indigo-600 px-4 py-2 rounded-lg text-sm font-medium"
                >
                  + Add Your School
                </button>
              </div>
            ) : (
              <form onSubmit={handleUploadPaper} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">School</label>
                    <select
                      required
                      value={uploadSchoolId}
                      onChange={(e) => setUploadSchoolId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm"
                    >
                      <option value="">Select school...</option>
                      {schools.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.city})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Class / Grade</label>
                    <input
                      type="text"
                      required
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      placeholder="e.g. 10 or 12"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Subject</label>
                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="e.g. Physical Education"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Option A: Upload Photo of Question Paper
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Option B: Or Paste Question Paper Text
                  </label>
                  <textarea
                    rows={6}
                    value={paperText}
                    onChange={(e) => setPaperText(e.target.value)}
                    placeholder="Paste your exam questions here..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" /> AI is reading paper & writing Answer Bank...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" /> Upload & Generate AI Answer Bank
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        )}

        {/* BROWSE SCHOOLS TAB */}
        {activeTab === "browse" && !selectedSchool && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-bold">School Directory</h2>
                <p className="text-sm text-slate-400">Select your school to view past papers, AI answer banks, and exam predictions.</p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Search school or city..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {schools.length === 0 ? (
              <div className="text-center py-16 bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl">
                <BookOpen className="w-10 h-10 text-indigo-400 mx-auto mb-3" />
                <h3 className="text-lg font-semibold mb-1">Your Vault is Ready!</h3>
                <p className="text-sm text-slate-400 max-w-md mx-auto mb-5">
                  No schools have been added yet. Be the first to add your school and upload a question paper!
                </p>
                <button
                  onClick={() => setActiveTab("add-school")}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl text-sm font-medium inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Add First School
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {filteredSchools.map((school) => {
                  const count = papers.filter((p) => p.schoolId === school.id).length;
                  return (
                    <div
                      key={school.id}
                      onClick={() => {
                        setSelectedSchool(school);
                        setSelectedPaper(null);
                        setPrediction(null);
                      }}
                      className="bg-slate-900 border border-slate-800 hover:border-indigo-500/60 p-5 rounded-2xl cursor-pointer transition"
                    >
                      <h3 className="font-bold text-lg text-white">{school.name}</h3>
                      <p className="text-sm text-slate-400 mb-4">{school.city}</p>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-indigo-500/10 text-indigo-300 px-2.5 py-1 rounded-full">
                        <FileText className="w-3.5 h-3.5" /> {count} {count === 1 ? "Paper" : "Papers"} Solved
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SELECTED SCHOOL VIEW */}
        {activeTab === "browse" && selectedSchool && (
          <div>
            <button
              onClick={() => {
                setSelectedSchool(null);
                setSelectedPaper(null);
              }}
              className="text-sm text-indigo-400 hover:underline mb-4 inline-block"
            >
              ← Back to all schools
            </button>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold">{selectedSchool.name}</h2>
                <p className="text-sm text-slate-400">{selectedSchool.city} • {schoolPapers.length} Papers in Vault</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setUploadSchoolId(selectedSchool.id);
                    setActiveTab("upload");
                  }}
                  className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5"
                >
                  <Upload className="w-4 h-4" /> Add Paper
                </button>
                {schoolPapers.length > 0 && (
                  <button
                    onClick={() => handlePredictPaper(selectedSchool, schoolPapers)}
                    disabled={predicting}
                    className="bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5"
                  >
                    {predicting ? <Loader2 className="w-4 h-4 animate-spin" /> : <BrainCircuit className="w-4 h-4" />}
                    Predict Next Exam Paper
                  </button>
                )}
              </div>
            </div>

            {/* AI PREDICTED PAPER OUTPUT */}
            {prediction && (
              <div className="bg-indigo-950/30 border border-indigo-500/40 rounded-2xl p-6 mb-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="text-lg font-bold text-indigo-300 flex items-center gap-2">
                    <BrainCircuit className="w-5 h-5" /> AI Predicted Mock Exam
                  </h3>
                  <button
                    onClick={() => setShowPredAnswers(!showPredAnswers)}
                    className="text-xs bg-indigo-600 px-3 py-1.5 rounded-lg font-medium"
                  >
                    {showPredAnswers ? "Hide Answer Key" : "Reveal Answer Key"}
                  </button>
                </div>
                <p className="text-sm text-slate-300 mb-4 bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                  <strong>School Pattern DNA:</strong> {prediction.patternSummary}
                </p>
                <div className="space-y-3">
                  {prediction.predictedQuestions?.map((q, idx) => (
                    <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                      <div className="flex justify-between text-xs text-slate-400 mb-1">
                        <span>Q{q.qNum} • {q.topic}</span>
                        <span>[{q.marks} Marks]</span>
                      </div>
                      <p className="text-sm font-medium text-white">{q.questionText}</p>
                      {showPredAnswers && (
                        <div className="mt-2 pt-2 border-t border-slate-800 text-sm text-emerald-300">
                          <strong>Answer:</strong> {q.answer}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PAPERS LIST & ANSWER BANK */}
            {schoolPapers.length === 0 ? (
              <div className="text-center py-12 bg-slate-900/40 border border-slate-800 rounded-2xl">
                <p className="text-slate-400 mb-3">No papers uploaded for {selectedSchool.name} yet.</p>
                <button
                  onClick={() => {
                    setUploadSchoolId(selectedSchool.id);
                    setActiveTab("upload");
                  }}
                  className="bg-emerald-600 px-4 py-2 rounded-xl text-sm font-medium"
                >
                  Upload First Question Paper
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Uploaded Papers</h3>
                  {schoolPapers.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => setSelectedPaper(p)}
                      className={`p-4 rounded-xl border cursor-pointer transition ${
                        selectedPaper?.id === p.id
                          ? "bg-indigo-600/20 border-indigo-500"
                          : "bg-slate-900 border-slate-800 hover:border-slate-700"
                      }`}
                    >
                      <div className="font-bold text-white">{p.subject} (Class {p.grade})</div>
                      <div className="text-xs text-slate-400 mt-1">{p.examTitle} • {p.questions.length} Solved Questions</div>
                    </div>
                  ))}
                </div>

                <div className="lg:col-span-2">
                  {selectedPaper ? (
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                      <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-800">
                        <div>
                          <h3 className="text-xl font-bold">{selectedPaper.subject} — AI Answer Bank</h3>
                          <p className="text-xs text-slate-400">Class {selectedPaper.grade} • {selectedPaper.examTitle}</p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Verified AI Solutions
                        </span>
                      </div>
                      <div className="space-y-4">
                        {selectedPaper.questions.map((q, i) => (
                          <div key={i} className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                            <div className="flex justify-between text-xs text-indigo-400 font-medium mb-1">
                              <span>Q{q.qNum} • {q.topic}</span>
                              <span>{q.marks} Marks</span>
                            </div>
                            <p className="text-sm font-semibold text-white mb-3">{q.questionText}</p>
                            <div className="bg-slate-900/90 p-3 rounded-lg text-sm text-slate-300 whitespace-pre-line border-l-2 border-emerald-500">
                              {q.answer}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="h-full flex items-center justify-center bg-slate-900/30 border border-dashed border-slate-800 rounded-2xl p-12 text-slate-500 text-sm">
                      Click a paper on the left to open its AI Answer Bank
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
