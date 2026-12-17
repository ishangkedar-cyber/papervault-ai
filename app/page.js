// 1. Add this helper map near the top of app/page.js
const TERMS_BY_BOARD = {
  CBSE: ["Midterm 1", "Term 1", "Midterm 2", "Term 2", "Pre-Board"],
  ICSE: ["Term 1", "Term 2", "Term 3", "Prelims"],
  "Maharashtra State Board (SSC)": ["Unit Test 1", "Semester 1", "Unit Test 2", "Semester 2", "Prelims"],
  IB: ["Term 1", "Term 2", "Term 3", "Mock Exam"],
  IGCSE: ["Term 1", "Term 2", "Term 3", "Mock Exam"],
};

// 2. Add this state inside your component (alongside grade, subject, etc.)
const [term, setTerm] = useState("Term 1");
const activeBoard = selectedSchool?.board || "CBSE";
const termOptions = TERMS_BY_BOARD[activeBoard] || TERMS_BY_BOARD.CBSE;
