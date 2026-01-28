// src/components/ProtectedRoute.jsx
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import useAuthStore from '../stores/authStore';

export default function ProtectedRoute({ children }) {
  const token = useAuthStore((s) => s.token);
  const location = useLocation();

  // Chưa có token -> đưa về /login và nhớ đường dẫn hiện tại
  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Có token -> cho vào trang bảo vệ
  return children;
}
