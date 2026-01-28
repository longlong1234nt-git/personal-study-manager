// src/pages/ProfilePage.jsx
import React, { useEffect, useState } from 'react';
import { 
  Container, Paper, Grid, Typography, TextField, Button, 
  Avatar, Box, FormControl, FormControlLabel, Radio, RadioGroup,
  CircularProgress, Alert, MenuItem, Select,
  // --- THÊM CÁC COMPONENT CHO DIALOG PIN ---
  Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
import { getProfile, updateProfile, updateParentPin } from '../services/userService';
import useAuthStore from '../stores/authStore';

// Helper tạo danh sách ngày/tháng/năm
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const MONTHS = [
  'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
  'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
];
const YEARS = Array.from({ length: 100 }, (_, i) => new Date().getFullYear() - i);

export default function ProfilePage() {
  const { user: authUser, login } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  
  // --- STATE CHO PIN ---
  const [openPinDialog, setOpenPinDialog] = useState(false);
  const [pinCode, setPinCode] = useState('');
  // --------------------

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    fullname: '',
    phone: '',
    gender: 'other',
    birthdate: '',
    avatar: ''
  });

  // State riêng cho ngày/tháng/năm để hiển thị đẹp
  const [dobDay, setDobDay] = useState('');
  const [dobMonth, setDobMonth] = useState('');
  const [dobYear, setDobYear] = useState('');

  useEffect(() => {
    fetchUserData();
  }, []);

  // Sync ngày tháng năm từ string YYYY-MM-DD
  useEffect(() => {
    if (formData.birthdate) {
      const [y, m, d] = formData.birthdate.split('-');
      setDobYear(y);
      setDobMonth(m);
      setDobDay(d);
    }
  }, [formData.birthdate]);

  const fetchUserData = async () => {
    setLoading(true);
    try {
      const data = await getProfile();
      setFormData({
        username: data.username || '',
        email: data.email || '',
        fullname: data.fullname || '',
        phone: data.phone || '', // Nếu null thì trả về chuỗi rỗng
        gender: data.gender || 'other',
        birthdate: data.birthdate || '',
        avatar: data.avatar || ''
      });
    } catch (error) {
      console.error("Lỗi tải hồ sơ:", error);
      setMsg({ type: 'error', text: 'Không tải được thông tin hồ sơ.' });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };
  

  // --- HÀM XỬ LÝ ẢNH MỚI ---
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
        // Kiểm tra dung lượng file (giới hạn 1MB)
        if (file.size > 1024 * 1024) {
            setMsg({ type: 'error', text: 'Ảnh quá lớn! Vui lòng chọn ảnh dưới 1MB.' });
            return;
        }

        // Chuyển file sang Base64 để hiển thị và gửi lên server
        const reader = new FileReader();
        reader.onloadend = () => {
            setFormData({ ...formData, avatar: reader.result });
        };
        reader.readAsDataURL(file);
    }
  };
  // ------------------------------------------

  const handleDobChange = (field, value) => {
    // Cập nhật state cục bộ
    if (field === 'day') setDobDay(value);
    if (field === 'month') setDobMonth(value);
    if (field === 'year') setDobYear(value);

    // Ghép lại thành chuỗi YYYY-MM-DD
    const d = field === 'day' ? value : dobDay;
    const m = field === 'month' ? value : dobMonth;
    const y = field === 'year' ? value : dobYear;

    if (d && m && y) {
      setFormData(prev => ({ ...prev, birthdate: `${y}-${m.toString().padStart(2,'0')}-${d.toString().padStart(2,'0')}` }));
    }
  };

  // --- HÀM LƯU THÔNG TIN CÁ NHÂN ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ type: '', text: '' });

    try {
      const updatedUser = await updateProfile(formData);
      const token = localStorage.getItem('token');
      login({ token, user: updatedUser }); 
      setMsg({ type: 'success', text: 'Lưu hồ sơ thành công!' });
    } catch (error) {
      const errorText = error.response?.data?.message || 'Cập nhật thất bại. Vui lòng thử lại.';
      setMsg({ type: 'error', text: errorText });
    } finally {
      setSaving(false);
    }
  };

  // --- HÀM LƯU MÃ PIN PHỤ HUYNH ---
  const handleSavePin = async () => {
    if (!pinCode || pinCode.length < 4 || pinCode.length > 6) {
        setMsg({ type: 'error', text: 'Mã PIN phải từ 4 đến 6 chữ số' });
        return;
    }
    
    try {
        await updateParentPin(pinCode);
        setMsg({ type: 'success', text: 'Đã thiết lập mã PIN bảo vệ thành công!' });
        setOpenPinDialog(false);
        setPinCode(''); // Reset ô nhập
    } catch (error) {
        setMsg({ type: 'error', text: 'Lỗi khi lưu mã PIN. Vui lòng thử lại.' });
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress />
      </Box>
    );
  }

  // Style chung cho Label
  const LabelText = ({ children }) => (
    <Typography color="text.secondary" sx={{ minWidth: 100, textAlign: { sm: 'right' }, pr: { sm: 3 }, pt: 1 }}>
      {children}
    </Typography>
  );

  return (
    <Box sx={{ bgcolor: '#fff', minHeight: '100vh', py: 4 }}>
      <Container maxWidth="lg">
        <Paper elevation={0} sx={{ p: { xs: 2, md: 5 }, borderRadius: 0 }}>
          
          <Box mb={4} borderBottom="1px solid #eee" pb={2}>
            <Typography variant="h5" fontWeight={600} gutterBottom>Hồ Sơ Của Tôi</Typography>
            <Typography variant="body2" color="text.secondary">Quản lý thông tin hồ sơ để bảo mật tài khoản</Typography>
          </Box>

          {msg.text && (
            <Alert severity={msg.type} sx={{ mb: 3 }}>{msg.text}</Alert>
          )}

          <form onSubmit={handleSubmit}>
            <Grid container spacing={4}>
              
              {/* CỘT TRÁI: FORM */}
              <Grid item xs={12} md={8} sx={{ pr: { md: 4 }, borderRight: { md: '1px solid #eee' } }}>
                <Grid container spacing={3} alignItems="center">
                  
                  <Grid item xs={12} sm={3}><LabelText>Tên người dùng</LabelText></Grid>
                  <Grid item xs={12} sm={9}>
                    <Typography variant="body1" fontWeight={500}>{formData.username}</Typography>
                  </Grid>

                  <Grid item xs={12} sm={3}><LabelText>Email</LabelText></Grid>
                  <Grid item xs={12} sm={9}>
                    <Typography variant="body1">
                      {formData.email} 
                    </Typography>
                  </Grid>

                  <Grid item xs={12} sm={3}><LabelText>Số điện thoại</LabelText></Grid>
                  <Grid item xs={12} sm={9}>
                    <TextField 
                        fullWidth size="small" name="phone" 
                        value={formData.phone} onChange={handleChange} 
                        placeholder="Nhập số điện thoại"
                        type="tel"
                    />
                  </Grid>

                  <Grid item xs={12} sm={3}><LabelText>Giới tính</LabelText></Grid>
                  <Grid item xs={12} sm={9}>
                    <RadioGroup row name="gender" value={formData.gender} onChange={handleChange}>
                      <FormControlLabel value="Nam" control={<Radio size="small" />} label="Nam" />
                      <FormControlLabel value="Nữ" control={<Radio size="small" />} label="Nữ" />
                      <FormControlLabel value="Khác" control={<Radio size="small" />} label="Khác" />
                    </RadioGroup>
                  </Grid>

                  <Grid item xs={12} sm={3}><LabelText>Ngày sinh</LabelText></Grid>
                  <Grid item xs={12} sm={9}>
                    <Grid container spacing={2}>
                      <Grid item xs={4}>
                        <FormControl fullWidth size="small">
                          <Select displayEmpty value={dobDay} onChange={(e) => handleDobChange('day', e.target.value)}>
                            <MenuItem value="" disabled>Ngày</MenuItem>
                            {DAYS.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid item xs={4}>
                        <FormControl fullWidth size="small">
                          <Select displayEmpty value={dobMonth} onChange={(e) => handleDobChange('month', e.target.value)}>
                            <MenuItem value="" disabled>Tháng</MenuItem>
                            {MONTHS.map((m, i) => <MenuItem key={i} value={i + 1}>{m}</MenuItem>)}
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid item xs={4}>
                        <FormControl fullWidth size="small">
                          <Select displayEmpty value={dobYear} onChange={(e) => handleDobChange('year', e.target.value)}>
                            <MenuItem value="" disabled>Năm</MenuItem>
                            {YEARS.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
                          </Select>
                        </FormControl>
                      </Grid>
                    </Grid>
                  </Grid>

                  {/* Button Submit Profile */}
                  <Grid item xs={12} sm={3}></Grid>
                  <Grid item xs={12} sm={9}>
                    <Button 
                      type="submit" variant="contained" size="large" 
                      disabled={saving} 
                      sx={{ 
                        mt: 2, px: 4, 
                        bgcolor: '#402deeff',
                        '&:hover': { bgcolor: '#2511d7ff' } 
                      }}
                    >
                      {saving ? 'Đang lưu...' : 'Lưu'}
                    </Button>
                  </Grid>
                </Grid>

                {/* --- KHU VỰC BẢO MẬT & PHỤ HUYNH --- */}
                <Box mt={6} pt={3} borderTop="1px solid #eee">
                    <Typography variant="h6" gutterBottom fontWeight={600}>Bảo mật & Phụ huynh</Typography>
                    <Typography variant="body2" color="text.secondary" mb={2}>
                        Thiết lập mã PIN để quản lý chế độ phụ huynh, duyệt phần thưởng và kiểm soát giờ học.
                    </Typography>
                    <Button 
                        variant="outlined" 
                        color="primary"
                        onClick={() => setOpenPinDialog(true)}
                        sx={{ textTransform: 'none' }}
                    >
                        Thiết lập Mã PIN (Parent Lock)
                    </Button>
                </Box>

              </Grid>

              {/* CỘT PHẢI: AVATAR */}
              <Grid item xs={12} md={4} sx={{ textAlign: 'center', pt: 4 }}>
                <Avatar 
                  src={formData.avatar} 
                  sx={{ 
                    width: 100, height: 100, mx: 'auto', mb: 2, 
                    fontSize: 40, bgcolor: '#f5f5f5', color: '#bdbdbd',
                    border: '1px solid #e0e0e0'
                  }}
                >
                  {!formData.avatar && (formData.username?.charAt(0).toUpperCase())}
                </Avatar>
                
                <Button variant="outlined" component="label" sx={{ textTransform: 'none', color: '#555', borderColor: '#ddd' }}>
                  Chọn Ảnh
                  <input hidden accept="image/*" type="file" onChange={handleFileChange} />
                </Button>
                
                <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
                  Dụng lượng file tối đa 1 MB<br/>Định dạng: .JPEG, .PNG
                </Typography>
              </Grid>

            </Grid>
          </form>

          {/* --- DIALOG NHẬP PIN --- */}
          <Dialog open={openPinDialog} onClose={() => setOpenPinDialog(false)}>
            <DialogTitle>Thiết lập mã PIN bảo vệ</DialogTitle>
            <DialogContent>
                <Typography variant="body2" sx={{ mb: 2 }}>
                    Nhập 4-6 chữ số. Mã này dùng để truy cập khu vực dành cho phụ huynh.
                </Typography>
                <TextField
                    autoFocus
                    margin="dense"
                    label="Nhập mã PIN"
                    type="password"
                    fullWidth
                    variant="outlined"
                    inputProps={{ maxLength: 6, pattern: "[0-9]*" }}
                    value={pinCode}
                    onChange={(e) => {
                        const val = e.target.value;
                        // Chỉ cho phép nhập số
                        if (/^\d*$/.test(val)) setPinCode(val);
                    }}
                />
            </DialogContent>
            <DialogActions>
                <Button onClick={() => setOpenPinDialog(false)} color="inherit">Hủy</Button>
                <Button onClick={handleSavePin} variant="contained" color="primary">Lưu PIN</Button>
            </DialogActions>
          </Dialog>

        </Paper>
      </Container>
    </Box>
  );
}