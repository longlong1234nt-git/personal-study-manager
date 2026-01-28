// src/pages/ResetPasswordPage.jsx
import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { resetPassword } from '../services/authService';

// MUI Components
import {
  Container,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Box,
  Alert,
  InputAdornment,
  IconButton,
  CircularProgress
} from '@mui/material';

// MUI Icons
import KeyIcon from '@mui/icons-material/Key';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import LockResetIcon from '@mui/icons-material/LockReset';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const { token: tokenFromPath } = useParams();
  const [sp] = useSearchParams();

  // Lấy token từ path hoặc query string
  const token = (tokenFromPath || sp.get('token') || '').trim();

  // State quản lý form
  const [pwd, setPwd] = useState('');
  const [pwd2, setPwd2] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showPwd2, setShowPwd2] = useState(false);
  
  // State quản lý UI/Logic
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState('info'); // 'info', 'error', 'success'
  const [submitting, setSubmitting] = useState(false);

  // Validation logic
  const isLengthValid = pwd.length >= 8;
  const isMatch = pwd === pwd2;
  const canSubmit = Boolean(token) && isLengthValid && isMatch && !submitting;

  useEffect(() => {
    if (!token) {
      setMsg('Thiếu token hoặc liên kết không hợp lệ. Vui lòng kiểm tra lại email.');
      setMsgType('error');
    } else {
      setMsg('');
    }
  }, [token]);

  async function onSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setMsg('');
    
    try {
      await resetPassword(token, pwd);
      setMsgType('success');
      setMsg('Đặt lại mật khẩu thành công! Đang chuyển về trang đăng nhập...');
      
      // Chuyển hướng sau 1.5s để người dùng kịp đọc thông báo
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setMsgType('error');
      const detail =
        err?.response?.data?.message ||
        err?.response?.data?.detail ||
        'Token không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu lại.';
      setMsg(detail);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
//        background: 'linear-gradient(to right, #eef2f3, #8e9eab)', // Background xám xanh nhẹ, đồng bộ với Login/Register
        background: 'url(/images/background2.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed',
        p: 2
      }}
    >
      <Container maxWidth="sm">
        <Card elevation={4} sx={{ borderRadius: 3, overflow: 'visible' }}>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            
            {/* Header: Icon & Title */}
            <Box sx={{ textAlign: 'center', mb: 3 }}>
              <Box 
                sx={{ 
                  width: 60, height: 60, 
                  bgcolor: 'primary.light', 
                  color: 'primary.main',
                  borderRadius: '50%', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  mx: 'auto',
                  mb: 2,
                  background: 'linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%)'
                }}
              >
                <LockResetIcon fontSize="large" color="primary" />
              </Box>
              <Typography 
                variant="h4" 
                fontWeight={700} 
                gutterBottom
                sx={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                Đặt lại mật khẩu
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Nhập mật khẩu mới của bạn bên dưới để tiếp tục truy cập.
              </Typography>
            </Box>

            {/* Notification Area */}
            {msg && (
              <Alert severity={msgType} sx={{ mb: 3 }}>
                {msg}
              </Alert>
            )}

            {!token ? (
              // View khi không có token (Lỗi link)
              <Box textAlign="center">
                <Button 
                  component={Link} 
                  to="/forgot-password" 
                  variant="contained"
                  startIcon={<ArrowBackIcon />}
                  sx={{ 
                    borderRadius: 2,
                    textTransform: 'none',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                  }}
                >
                  Quay lại trang Quên mật khẩu
                </Button>
              </Box>
            ) : (
              // Form đặt lại mật khẩu
              <Box component="form" onSubmit={onSubmit} noValidate>
                
                {/* Password Input */}
                <TextField
                  label="Mật khẩu mới"
                  type={showPwd ? 'text' : 'password'}
                  fullWidth
                  margin="normal"
                  value={pwd}
                  onChange={(e) => setPwd(e.target.value)}
                  required
                  disabled={submitting}
                  placeholder="Ít nhất 8 ký tự"
                  error={pwd.length > 0 && !isLengthValid}
                  helperText={pwd.length > 0 && !isLengthValid ? "Mật khẩu phải có ít nhất 8 ký tự" : ""}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start"><KeyIcon color="action" /></InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton onClick={() => setShowPwd(!showPwd)} edge="end">
                          {showPwd ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    )
                  }}
                />

                {/* Confirm Password Input */}
                <TextField
                  label="Nhập lại mật khẩu"
                  type={showPwd2 ? 'text' : 'password'}
                  fullWidth
                  margin="normal"
                  value={pwd2}
                  onChange={(e) => setPwd2(e.target.value)}
                  required
                  disabled={submitting}
                  placeholder="Xác nhận mật khẩu mới"
                  error={pwd2.length > 0 && !isMatch}
                  helperText={pwd2.length > 0 && !isMatch ? "Mật khẩu nhập lại không khớp" : ""}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start"><KeyIcon color="action" /></InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton onClick={() => setShowPwd2(!showPwd2)} edge="end">
                          {showPwd2 ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    )
                  }}
                />

                {/* Submit Button */}
                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  disabled={!canSubmit}
                  size="large"
                  sx={{
                    mt: 3,
                    mb: 2,
                    py: 1.5,
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    fontWeight: 600,
                    borderRadius: 2,
                    textTransform: 'none',
                    boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                    }
                  }}
                >
                  {submitting ? <CircularProgress size={24} color="inherit" /> : 'Cập nhật mật khẩu'}
                </Button>

                {/* Back to Login */}
                <Box textAlign="center" mt={1}>
                  <Link to="/login" style={{ textDecoration: 'none' }}>
                    <Typography 
                      variant="body2" 
                      color="primary" 
                      sx={{ 
                        fontWeight: 500, 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        gap: 0.5,
                        '&:hover': { textDecoration: 'underline' }
                      }}
                    >
                      <ArrowBackIcon sx={{ fontSize: 16 }} /> Quay lại đăng nhập
                    </Typography>
                  </Link>
                </Box>
              </Box>
            )}
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}