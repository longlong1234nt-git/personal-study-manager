import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Font Roboto cho MUI
import '@fontsource/roboto/300.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';

import { Box, CssBaseline, GlobalStyles, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';

// --- IMPORT CONTEXT & STORE ---
import { FocusProvider } from './contexts/FocusContext';
import useAuthStore from './stores/authStore';
import AppThemeProvider from './theme/AppThemeProvider';

// --- IMPORT SOCKET SERVICE ---
import { connectSocket, disconnectSocket } from './services/socketService';

// Import Pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import TodayDashboard from './pages/TodayDashboard';
import CalendarPage from './pages/CalendarPage';
import SubjectsPage from './pages/SubjectsPage';
import ExamsPage from './pages/ExamsPage';
import ExamFormPage from './pages/ExamFormPage';
import DecksPage from './pages/DecksPage';
import DeckDetailPage from './pages/DeckDetailPage';
import TagsPage from './pages/TagsPage';
import TaskDetailPage from './pages/TaskDetailPage';
import FocusPage from './pages/FocusPage';
import ScheduleWeekPage from './pages/ScheduleWeekPage';
import TaskFormPage from './pages/TaskFormPage';
import ProfilePage from './pages/ProfilePage';
import RewardStorePage from './pages/RewardStorePage';
import RewardManagementPage from './pages/RewardManagementPage';
import ZipUploadComponent from './pages/ImportPage';

import ProtectedRoute from './components/ProtectedRoute';
import Navbar, { NAVBAR_WIDTH } from './components/Navbar';
import ActivityLogPage from './pages/ActivityLogPage'

// Component con để xử lý logic hiển thị và Socket
function AppContent() {
  const location = useLocation();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));

  // --- KẾT NỐI SOCKET TOÀN CỤC ---
  useEffect(() => {
    if (user) {
      // Lấy userId chính xác
      const userId = user.userId || user.id;
      if (userId) {
        // console.log("🔌 App: Connecting socket for user", userId);
        connectSocket(userId);
      }
    } else {
      disconnectSocket();
    }
    // Cleanup khi unmount (optional, thường AppContent ít khi unmount)
    // return () => disconnectSocket();
  }, [user]);
  // ----------------------------------

  const hideNavbarRoutes = ['/login', '/register', '/forgot-password', '/reset-password'];
  const isHiddenRoute = hideNavbarRoutes.some(route => location.pathname.startsWith(route));
  const showNavbar = token && !isHiddenRoute;
  const contentMarginLeft = showNavbar && isDesktop ? `${NAVBAR_WIDTH}px` : 0;

  return (
    <>
      {showNavbar && <Navbar />}

      <Box
        component="main"
        sx={{
          ml: contentMarginLeft,
          minHeight: '100vh',
          bgcolor: 'background.default',
          p: { xs: 2, md: 3 }
        }}
      >
        <ToastContainer position="top-right" autoClose={3000} />

        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

          {/* Protected */}
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/calendar"  element={<ProtectedRoute><CalendarPage /></ProtectedRoute>} />
          <Route path="/today"     element={<ProtectedRoute><TodayDashboard /></ProtectedRoute>} />
          <Route path="/tasks/new" element={<ProtectedRoute><TaskFormPage /></ProtectedRoute>} />
          <Route path="/subjects"  element={<ProtectedRoute><SubjectsPage /></ProtectedRoute>} />
          <Route path="/exams"     element={<ProtectedRoute><ExamsPage /></ProtectedRoute>} />
          <Route path="/exams/new" element={<ProtectedRoute><ExamFormPage /></ProtectedRoute>} />
          <Route path="/exams/:examId/edit" element={<ProtectedRoute><ExamFormPage /></ProtectedRoute>} />
          <Route path="/decks"     element={<ProtectedRoute><DecksPage /></ProtectedRoute>} />
          <Route path="/decks/:deckId" element={<ProtectedRoute><DeckDetailPage /></ProtectedRoute>} />
          <Route path="/tags"      element={<ProtectedRoute><TagsPage /></ProtectedRoute>} />
          <Route path="/tasks/:taskId" element={<ProtectedRoute><TaskDetailPage /></ProtectedRoute>} />
          <Route path="/schedule"  element={<ProtectedRoute><ScheduleWeekPage /></ProtectedRoute>} />
          <Route path="/focus"     element={<ProtectedRoute><FocusPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/rewards" element={<ProtectedRoute><RewardStorePage /></ProtectedRoute>} />
          <Route path="/rewards-management" element={<ProtectedRoute><RewardManagementPage /></ProtectedRoute>} />
          <Route path="/activity-logs" element={<ProtectedRoute><ActivityLogPage/></ProtectedRoute>} />
          <Route path="/import" element={<ProtectedRoute><ZipUploadComponent /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Box>
    </>
  );
}

function App() {
  return (
    <AppThemeProvider>
      {/* 1. CssBaseline & GlobalStyles nên ở ngoài cùng */}
      <CssBaseline />
      <GlobalStyles styles={{
        'html, body, #root': { height: '100%', backgroundColor: '#fff', backgroundImage: 'none' },
        body: { overflowY: 'auto' }
      }} />

      {/* 2. BrowserRouter bọc ngoài để các Provider bên trong dùng được hook điều hướng (nếu cần) */}
      <BrowserRouter>
        {/* 3. FocusProvider bọc AppContent */}
        <FocusProvider>
          <AppContent />
        </FocusProvider>
      </BrowserRouter>
    </AppThemeProvider>
  );
}

export default App;