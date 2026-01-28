import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';

// MUI Components
import {
  Box,
  Typography,
  Grid,
  Checkbox,
  FormControlLabel,
  InputAdornment,
  IconButton,
  CircularProgress,
  Button,
  TextField,
  Container,
  Card,
  CardContent,
  MenuItem,
  LinearProgress,
  Alert
} from '@mui/material';

// MUI Icons
import {
  Visibility,
  VisibilityOff,
  Email,
  Lock,
  Person,
  Badge, // Icon cho vai trò
  CheckCircle,
  Error,
  Info
} from '@mui/icons-material';

function RegisterPage() {
  const navigate = useNavigate();

  // Form states
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student', // Mặc định
    acceptTerms: false
  });

  // UI states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [passwordStrength, setPasswordStrength] = useState(0);

  // Tính toán độ mạnh mật khẩu
  useEffect(() => {
    if (!formData.password) {
      setPasswordStrength(0);
      return;
    }
    let strength = 0;
    const pwd = formData.password;
    if (pwd.length >= 6) strength += 20;
    if (pwd.length >= 10) strength += 20;
    if (/[A-Z]/.test(pwd)) strength += 20;
    if (/[0-9]/.test(pwd)) strength += 20;
    if (/[^A-Za-z0-9]/.test(pwd)) strength += 20;
    setPasswordStrength(Math.min(strength, 100));
  }, [formData.password]);

  // Handle input changes
  const handleInputChange = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));

    // Xóa lỗi khi user bắt đầu gõ lại
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  // Validate Form
  const validateForm = () => {
    const newErrors = {};

    if (!formData.username.trim()) newErrors.username = 'Tên người dùng là bắt buộc';
    
    if (!formData.email.trim()) newErrors.email = 'Email là bắt buộc';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Email không hợp lệ';

    if (!formData.password) newErrors.password = 'Mật khẩu là bắt buộc';
    else if (formData.password.length < 6) newErrors.password = 'Mật khẩu phải có ít nhất 6 ký tự';

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Mật khẩu xác nhận không khớp';
    }

    if (!formData.acceptTerms) {
      newErrors.acceptTerms = 'Bạn cần đồng ý với điều khoản sử dụng';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!validateForm()) return;

    setLoading(true);
    try {
      // Gọi API
      await axios.post('http://localhost:3000/api/auth/register', {
        username: formData.username,
        email: formData.email,
        password: formData.password,
        role: formData.role,
      });

      toast.success('Đăng ký thành công! Vui lòng đăng nhập.');
      navigate('/'); // Chuyển về trang Login
    } catch (error) {
      console.error("Lỗi đăng ký:", error);
      const msg = error.response?.data?.message || 'Đăng ký thất bại. Vui lòng thử lại.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Helper: Màu thanh độ mạnh mật khẩu
  const getStrengthColor = () => {
    if (passwordStrength < 40) return 'error';
    if (passwordStrength < 80) return 'warning';
    return 'success';
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
//        background: 'linear-gradient(to right, #eef2f3, #8e9eab)',
        background: 'url(/images/register1.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachemnt: 'fixed',
        py: 4, px: 2
      }}
    >
      <Container component="main" maxWidth="xs">
        
        {/* Header */}
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <Typography
            variant="h3"
            sx={{
              fontWeight: 700,
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              // background: 'url(/images/register.jpg)',
              // backgroundSize : 'cover',
              // backgroundPosition: 'center',
              // backgroundRepeat: 'no-repeat',
              // backgroundAttachment: 'fixed',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              fontSize: { xs: '1.8rem', sm: '2.2rem' },
              mb: 1
            }}
          >
            Tạo Tài Khoản
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Tham gia cùng chúng tôi ngay hôm nay
          </Typography>
        </Box>

        {/* Form Card */}
        <Card elevation={4} sx={{ borderRadius: 3 }}>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Box component="form" onSubmit={handleSubmit} noValidate>
              
              {/* Username */}
              <TextField
                fullWidth
                label="Tên người dùng"
                value={formData.username}
                onChange={handleInputChange('username')}
                error={!!errors.username}
                helperText={errors.username}
                disabled={loading}
                margin="normal"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start"><Person color="action" /></InputAdornment>
                  ),
                }}
              />

              {/* Email */}
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={formData.email}
                onChange={handleInputChange('email')}
                error={!!errors.email}
                helperText={errors.email}
                disabled={loading}
                margin="normal"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start"><Email color="action" /></InputAdornment>
                  ),
                }}
              />

              {/* Password */}
              <TextField
                fullWidth
                label="Mật khẩu"
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={handleInputChange('password')}
                error={!!errors.password}
                helperText={errors.password}
                disabled={loading}
                margin="normal"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start"><Lock color="action" /></InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />

              {/* Password Strength Bar */}
              {formData.password && (
                <Box sx={{ mt: 1, mb: 2 }}>
                  <Box display="flex" alignItems="center" justifyContent="space-between" mb={0.5}>
                    <Typography variant="caption" color="text.secondary">Độ mạnh</Typography>
                    <Typography variant="caption" fontWeight="bold" color={`${getStrengthColor()}.main`}>
                      {passwordStrength < 40 ? 'Yếu' : passwordStrength < 80 ? 'Khá' : 'Mạnh'}
                    </Typography>
                  </Box>
                  <LinearProgress 
                    variant="determinate" 
                    value={passwordStrength} 
                    color={getStrengthColor()} 
                    sx={{ height: 6, borderRadius: 3 }} 
                  />
                </Box>
              )}

              {/* Confirm Password */}
              <TextField
                fullWidth
                label="Xác nhận mật khẩu"
                type={showConfirmPassword ? 'text' : 'password'}
                value={formData.confirmPassword}
                onChange={handleInputChange('confirmPassword')}
                error={!!errors.confirmPassword}
                helperText={errors.confirmPassword}
                disabled={loading}
                margin="normal"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start"><Lock color="action" /></InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowConfirmPassword(!showConfirmPassword)} edge="end">
                        {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />

              {/* Role Selection */}
              {/* <TextField
                select
                fullWidth
                label="Vai trò"
                value={formData.role}
                onChange={handleInputChange('role')}
                disabled={loading}
                margin="normal"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start"><Badge color="action" /></InputAdornment>
                  ),
                }}
              >
                <MenuItem value="student">Học sinh</MenuItem>
                <MenuItem value="owner">Chủ hệ thống</MenuItem>
              </TextField> */}

              {/* Terms Checkbox */}
              <FormControlLabel
                control={
                  <Checkbox
                    checked={formData.acceptTerms}
                    onChange={handleInputChange('acceptTerms')}
                    color="primary"
                    disabled={loading}
                  />
                }
                label={
                  <Typography variant="body2" sx={{ fontSize: '0.85rem' }}>
                    Tôi đồng ý với <Link to="#" style={{ color: '#1976d2' }}>điều khoản sử dụng</Link>
                  </Typography>
                }
                sx={{ mt: 1 }}
              />
              {errors.acceptTerms && <Alert severity="error" sx={{ mt: 1, py: 0 }}>{errors.acceptTerms}</Alert>}

              {/* Submit Button */}
              <Button
                type="submit"
                fullWidth
                variant="contained"
                disabled={loading}
                sx={{
                  mt: 3, mb: 2, py: 1.5,
                  fontWeight: 600,
                  fontSize: '1rem',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  borderRadius: 2,
                  textTransform: 'none',
                  boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
                  '&:hover': { background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)' }
                }}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : 'Đăng Ký'}
              </Button>

              {/* Login Link */}
              <Box textAlign="center" mt={2}>
                <Typography variant="body2" color="text.secondary">
                  Đã có tài khoản?{' '}
                  <Link to="/" style={{ color: '#1976d2', textDecoration: 'none', fontWeight: 600 }}>
                    Đăng nhập ngay
                  </Link>
                </Typography>
              </Box>

            </Box>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}

export default RegisterPage;