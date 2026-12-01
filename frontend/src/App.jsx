import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Documents from "./pages/Documents.jsx";
import Chat from "./pages/Chat.jsx";
import Summaries from "./pages/Summaries.jsx";
import ExamAnalyzer from "./pages/ExamAnalyzer.jsx";
import ImportantQuestions from "./pages/ImportantQuestions.jsx";
import PYQMatcher from "./pages/PYQMatcher.jsx";
import MCQPractice from "./pages/MCQPractice.jsx";
import Quiz from "./pages/Quiz.jsx";

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/documents" element={<Documents />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/summaries" element={<Summaries />} />
        <Route path="/exam" element={<ExamAnalyzer />} />
        <Route path="/important" element={<ImportantQuestions />} />
        <Route path="/pyq" element={<PYQMatcher />} />
        <Route path="/mcq" element={<MCQPractice />} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="*" element={<Dashboard />} />
      </Routes>
    </Layout>
  );
}
