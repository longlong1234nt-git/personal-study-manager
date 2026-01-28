// src/pages/ForgotPasswordPage.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { forgotPassword } from '../services/authService';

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
  CircularProgress
} from '@mui/material';

// MUI Icons
import EmailIcon from '@mui/icons-material/Email';
import LockResetIcon from '@mui/icons-material/LockReset';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SendIcon from '@mui/icons-material/Send';

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState(''); // email hoặc username
  const [status, setStatus] = useState(null); // Thông báo
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!identifier.trim()) return;
    
    setSubmitting(true);
    setStatus(null); // Reset status cũ

    try {
      // Gửi yêu cầu quên mật khẩu lên server
      await forgotPassword(identifier.trim());
      
      // Luôn hiển thị thông điệp trung tính (bảo mật)
      setStatus({
        type: 'success',
        msg: 'Nếu tài khoản tồn tại, chúng tôi đã gửi email hướng dẫn đặt lại mật khẩu. Vui lòng kiểm tra hộp thư (cả mục Spam).'
      });
    } catch (err) {
      console.error('forgot-password error:', err);
      // Vẫn trả thông điệp như trên để tránh lộ thông tin người dùng
      setStatus({
        type: 'success',
        msg: 'Nếu tài khoản tồn tại, chúng tôi đã gửi email hướng dẫn đặt lại mật khẩu. Vui lòng kiểm tra hộp thư (cả mục Spam).'
      });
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
//        background: 'linear-gradient(to right, #eef2f3, #8e9eab)', // Background xám xanh nhẹ
        background: 'url(/images/download.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed',
        p: 2    
      }}
    >
      <Container maxWidth="xs">
        <Card elevation={4} sx={{ borderRadius: 3 }}>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            
            {/* Header Icon & Title */}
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
                <LockResetIcon fontSize="large" />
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
                Quên Mật Khẩu?
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Đừng lo lắng! Hãy nhập email hoặc tên đăng nhập để nhận liên kết khôi phục.
              </Typography>
            </Box>

            {/* Form */}
            <Box component="form" onSubmit={handleSubmit} noValidate>
              <TextField
                fullWidth
                label="Email hoặc Tên đăng nhập"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="vd: student@example.com"
                required
                autoFocus
                disabled={submitting}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <EmailIcon color="action" />
                    </InputAdornment>
                  ),
                }}
                sx={{ mb: 3 }}
              />

              <Button
                type="submit"
                fullWidth
                variant="contained"
                disabled={submitting || !identifier.trim()}
                size="large"
                endIcon={!submitting && <SendIcon />}
                sx={{
                  py: 1.5,
                  mb: 3,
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
                {submitting ? <CircularProgress size={24} color="inherit" /> : 'Gửi liên kết đặt lại'}
              </Button>
            </Box>

            {/* Notification Status */}
            {status && (
              <Alert severity={status.type} sx={{ mb: 3, fontSize: '0.9rem' }}>
                {status.msg}
              </Alert>
            )}

            {/* Footer Link */}
            <Box textAlign="center">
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

          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}