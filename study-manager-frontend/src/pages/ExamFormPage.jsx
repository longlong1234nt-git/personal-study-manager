// src/pages/ExamFormPage.jsx
import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { createExam, getExam, updateExam } from '../services/examService';
// Đã xóa import getSubjects

// MUI Imports
import {
  Container, Paper, Typography, TextField, Button,
  Box, Grid, InputAdornment, Alert, CircularProgress
} from '@mui/material';

// Icons
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import EventIcon from '@mui/icons-material/Event';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import RoomIcon from '@mui/icons-material/Room';
import TimerIcon from '@mui/icons-material/Timer';
import DescriptionIcon from '@mui/icons-material/Description';

export default function ExamFormPage() {
  const navigate = useNavigate();
  const { examId } = useParams();
  const isEdit = !!examId;

  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);
  // Đã xóa state subjects

  const [form, setForm] = useState({
    // subject_id: '', // Đã xóa trường này
    exam_name: '',
    exam_date: '',
    start_time: '',
    duration_minutes: '',
    room: '',
    note: '',
  });

  // Load data exam (nếu edit)
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);

        // Nếu là edit, load info exam
        if (isEdit) {
          const data = await getExam(examId);
          setForm({
            // subject_id: data.subject_id ?? '',
            exam_name: data.exam_name ?? '',
            exam_date: data.exam_date ?? '',
            start_time: data.start_time ? String(data.start_time).slice(0, 5) : '',
            duration_minutes: data.duration_minutes ?? '',
            room: data.room ?? '',
            note: data.note ?? '',
          });
        }
      } catch (e) {
        setMsg('Không tải được dữ liệu.');
      } finally {
        setLoading(false);
      }
    })();
  }, [examId, isEdit]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (msg) setMsg('');
  };

  async function onSubmit(e) {
    e.preventDefault();
    try {
      setLoading(true);
      setMsg('');

      const payload = {
        // subject_id: Number(form.subject_id), // Đã xóa
        exam_name: String(form.exam_name || '').trim(),
        exam_date: form.exam_date,
        start_time: form.start_time || undefined,
        duration_minutes: form.duration_minutes === '' ? undefined : Number(form.duration_minutes),
        room: form.room || undefined,
        note: form.note || undefined,
      };

      // if (!payload.subject_id) return setMsg('Vui lòng chọn Môn học.'); // Đã xóa check này
      if (!payload.exam_name) return setMsg('Vui lòng nhập tên kỳ thi.');
      if (!payload.exam_date) return setMsg('Vui lòng chọn ngày thi.');

      if (isEdit) await updateExam(examId, payload);
      else await createExam(payload);

      navigate('/exams');
    } catch (e) {
      const m = e?.response?.data?.message || e?.response?.data?.error || e.message;
      setMsg(`Lưu thất bại: ${m}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Box sx={{ bgcolor: '#F4F6F8', minHeight: '100vh', py: 4 }}>
      <Container maxWidth="md">
        {/* Back Button */}
        <Button
          component={Link}
          to="/exams"
          startIcon={<ArrowBackIcon />}
          sx={{ mb: 2, textTransform: 'none', color: 'text.secondary' }}
        >
          Quay lại danh sách
        </Button>

        <Paper elevation={0} sx={{ p: 4, borderRadius: 3, boxShadow: 3 }}>
          <Box mb={3} textAlign="center">
            <Typography variant="h5" fontWeight={700} color="primary">
              {isEdit ? 'Cập nhật Kỳ thi' : 'Lên lịch thi mới'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {isEdit ? 'Chỉnh sửa thông tin chi tiết' : 'Thêm thông tin về bài kiểm tra sắp tới'}
            </Typography>
          </Box>

          {msg && <Alert severity="error" sx={{ mb: 3 }}>{msg}</Alert>}

          <Box component="form" onSubmit={onSubmit}>
            <Grid container spacing={3}>
              
              {/* Đã xóa Grid item chứa Subject Dropdown */}

              <Grid item xs={12}> {/* Sửa thành xs={12} để full width vì mất cột môn học */}
                <TextField
                  label="Tên kỳ thi *"
                  name="exam_name"
                  value={form.exam_name}
                  onChange={onChange}
                  placeholder="VD: Giữa kỳ, Cuối kỳ..."
                  fullWidth
                  required
                />
              </Grid>

              {/* Hàng 2: Ngày - Giờ - Thời lượng */}
              <Grid item xs={12} sm={4}>
                <TextField
                  type="date"
                  label="Ngày thi *"
                  name="exam_date"
                  value={form.exam_date}
                  onChange={onChange}
                  fullWidth
                  required
                  InputLabelProps={{ shrink: true }}
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><EventIcon color="action" /></InputAdornment>,
                  }}
                />
              </Grid>
              <Grid item xs={6} sm={4}>
                <TextField
                  type="time"
                  label="Giờ bắt đầu"
                  name="start_time"
                  value={form.start_time}
                  onChange={onChange}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><AccessTimeIcon color="action" /></InputAdornment>,
                  }}
                />
              </Grid>
              <Grid item xs={6} sm={4}>
                <TextField
                  type="number"
                  label="Thời lượng (phút)"
                  name="duration_minutes"
                  value={form.duration_minutes}
                  onChange={onChange}
                  fullWidth
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><TimerIcon color="action" /></InputAdornment>,
                  }}
                />
              </Grid>

              {/* Hàng 3: Phòng & Ghi chú */}
              <Grid item xs={12} sm={4}>
                <TextField
                  label="Phòng thi"
                  name="room"
                  value={form.room}
                  onChange={onChange}
                  fullWidth
                  placeholder="P.101 / Online"
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><RoomIcon color="action" /></InputAdornment>,
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={8}>
                <TextField
                  label="Ghi chú thêm"
                  name="note"
                  value={form.note}
                  onChange={onChange}
                  fullWidth
                  placeholder="Nội dung ôn tập, vật dụng cần mang..."
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><DescriptionIcon color="action" /></InputAdornment>,
                  }}
                />
              </Grid>
            </Grid>

            <Box mt={4} display="flex" justifyContent="flex-end" gap={2}>
               <Button variant="outlined" color="inherit" onClick={() => navigate('/exams')}>
                 Hủy bỏ
               </Button>
               <Button 
                 type="submit" 
                 variant="contained" 
                 disabled={loading}
                 startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                 sx={{ px: 4 }}
               >
                 {loading ? 'Đang lưu...' : (isEdit ? 'Cập nhật' : 'Tạo mới')}
               </Button>
            </Box>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}