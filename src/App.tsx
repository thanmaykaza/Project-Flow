import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './pages/ProtectedRoute';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import NewProject from './pages/NewProject';
import NewIssue from './pages/NewIssue';
import IssueDetail from './pages/IssueDetail';
import MyIssues from './pages/MyIssues';
import Tests from './pages/Tests';
import TestCycle from './pages/TestCycle';
import Analytics from './pages/Analytics';

export default function App() {
  return (
    <ProtectedRoute>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/new" element={<NewProject />} />
          <Route path="/projects/:id" element={<ProjectDetail />} />
          <Route path="/projects/:id/issues/new" element={<NewIssue />} />
          <Route path="/projects/:id/tests" element={<Tests />} />
          <Route path="/cycles/:id" element={<TestCycle />} />
          <Route path="/issues/:id" element={<IssueDetail />} />
          <Route path="/my-issues" element={<MyIssues />} />
        </Routes>
      </Layout>
    </ProtectedRoute>
  );
}
