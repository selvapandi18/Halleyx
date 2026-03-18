import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Navbar         from './components/Navbar';
import WorkflowList   from './pages/WorkflowList';
import WorkflowEditor from './pages/WorkflowEditor';
import RuleEditor     from './pages/RuleEditor';
import ExecutionPage  from './pages/ExecutionPage';
import AuditLog       from './pages/AuditLog';

function Layout({ children }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div style={{ paddingTop: '4rem' }}>
        {children}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          success: {
            style: {
              background: '#f0fdf4',
              border:     '1px solid #bbf7d0',
              color:      '#166534'
            },
            iconTheme: { primary: '#22c55e', secondary: '#f0fdf4' }
          },
          error: {
            style: {
              background: '#fef2f2',
              border:     '1px solid #fecaca',
              color:      '#991b1b'
            },
            iconTheme: { primary: '#ef4444', secondary: '#fef2f2' }
          }
        }}
      />

      <Routes>
        {/* Root → Workflows */}
        <Route path="/" element={<Navigate to="/workflows" replace />} />

        {/* Public pages — Navbar + content */}
        <Route path="/workflows" element={
          <Layout><WorkflowList /></Layout>
        } />

        <Route path="/workflows/new" element={
          <Layout><WorkflowEditor /></Layout>
        } />

        <Route path="/workflows/:id/edit" element={
          <Layout><WorkflowEditor /></Layout>
        } />

        <Route path="/rules/:stepId" element={
          <Layout><RuleEditor /></Layout>
        } />

        {/* Execution page — standalone, no layout clutter */}
        <Route path="/execute/:workflowId" element={
          <ExecutionPage />
        } />

        <Route path="/audit" element={
          <Layout><AuditLog /></Layout>
        } />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/workflows" replace />} />
      </Routes>
    </BrowserRouter>
  );
}