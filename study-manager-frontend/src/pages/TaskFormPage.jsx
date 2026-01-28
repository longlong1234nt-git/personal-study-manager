// src/pages/TaskFormPage.jsx
import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import apiClient from '../services/apiClient';
import { createTask } from '../services/taskService';

// MUI Components
import {
  Container, Paper, Typography, TextField, Button,
  Box, Grid, MenuItem, InputAdornment, Stack, Alert, CircularProgress
} from '@mui/material';

// Icons
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import SubjectIcon from '@mui/icons-material/Class';
import EventIcon from '@mui/icons-material/Event';
import TitleIcon from '@mui/icons-material/Title';
import DescriptionIcon from '@mui/icons-material/Description';

// Helper: Lấy ngày hôm nay YYYY-MM-DD
function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function TaskFormPage() {
  const nav = useNavigate();
  const [subjects, setSubjects] = useState([]);
  const [form, setForm] = useState({
    task_title: '',
    task_description: '',
    due_date: todayISO(),
    subject_id: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Lấy danh sách môn học
  useEffect(() => {
    (async () => {
      try {
        const res = await apiClient.get('/subjects');
        const list =
          Array.isArray(res?.data) ? res.data :
            Array.isArray(res?.data?.items) ? res.data.items :
              Array.isArray(res?.data?.rows) ? res.data.rows :
                [];
        setSubjects(list);
      } catch {
        setSubjects([]);
      }
    })();
  }, []);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    // Xóa lỗi khi người dùng nhập lại
    if (errorMsg) setErrorMsg('');
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.task_title.trim()) {
      setErrorMsg('Vui lòng nhập tiêu đề công việc.');
      return;
    }

    const payload = {
      task_title: form.task_title.trim(),
      task_description: form.task_description || null,
      due_date: form.due_date || null,
      subject_id:
        form.subject_id === '' ? null : Number.isNaN(Number(form.subject_id))
          ? null
          : Number(form.subject_id)
    };

    setSubmitting(true);
    setErrorMsg('');

    try {
      // 1. Gọi API tạo task
      // Backend sẽ tự động gửi socket emit 'data_updated' tới các client khác
      await createTask(payload);
      
      // 2. Chuyển hướng về Dashboard
      // Khi Dashboard mount, nó sẽ tự load lại dữ liệu mới nhất
      nav('/dashboard');
    } catch (err) {
      console.error('[TaskForm] create error:', err);
      const msg = err?.response?.data?.message || err?.message || 'Tạo công việc thất bại.';
      setErrorMsg(msg);
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{
      bgcolor: '#F4F6F8', minHeight: '100vh', py: 4, background: 'url(/images/greybackground.jpg)',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      backgroundAttachment: 'fixed'
    }}>
      <Container maxWidth="sm">
        {/* Nút quay lại */}
        <Button
          component={Link}
          to="/dashboard"
          startIcon={<ArrowBackIcon />}
          sx={{ mb: 2, textTransform: 'none', color: 'text.secondary' }}
        >
          Quay lại Dashboard
        </Button>

        <Paper elevation={0} sx={{ p: 4, borderRadius: 3, boxShadow: 3 }}>
          <Box mb={3} textAlign="center">
            <Typography variant="h5" fontWeight={700} color="primary">
              Tạo công việc mới
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Lên kế hoạch cho nhiệm vụ tiếp theo của bạn
            </Typography>
          </Box>

          {errorMsg && (
            <Alert severity="error" sx={{ mb: 3 }}>{errorMsg}</Alert>
          )}

          <Box component="form" onSubmit={onSubmit} noValidate>
            <Stack spacing={3}>
              {/* Tiêu đề */}
              <TextField
                label="Tiêu đề công việc"
                name="task_title"
                value={form.task_title}
                onChange={onChange}
                placeholder="VD: Ôn tập Toán chương 3"
                fullWidth
                required
                autoFocus
                variant="outlined"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <TitleIcon color="action" />
                    </InputAdornment>
                  ),
                }}
              />

              {/* Mô tả */}
              <TextField
                label="Chi tiết / Ghi chú"
                name="task_description"
                value={form.task_description}
                onChange={onChange}
                placeholder="Nhập nội dung chi tiết..."
                multiline
                minRows={3}
                fullWidth
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start" sx={{ mt: 1.5, alignSelf: 'flex-start' }}>
                      <DescriptionIcon color="action" />
                    </InputAdornment>
                  ),
                }}
              />

              <Grid container spacing={2}>
                {/* Ngày hết hạn */}
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Hạn chót"
                    type="date"
                    name="due_date"
                    value={form.due_date}
                    onChange={onChange}
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <EventIcon color="action" />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Grid>

                {/* Môn học - Đã bỏ comment để hiển thị */}
                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    label="Môn học"
                    name="subject_id"
                    value={form.subject_id}
                    onChange={onChange}
                    fullWidth
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <SubjectIcon color="action" />
                        </InputAdornment>
                      ),
                    }}
                  >
                    <MenuItem value="">
                      <em>-- Không chọn --</em>
                    </MenuItem>
                    {subjects.map((s) => (
                      <MenuItem key={s.subject_id} value={s.subject_id}>
                        {s.subject_name}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
              </Grid>

              {/* Nút hành động */}
              <Stack direction="row" spacing={2} sx={{ pt: 1 }}>
                <Button
                  variant="outlined"
                  color="inherit"
                  fullWidth
                  onClick={() => nav('/dashboard')}
                  disabled={submitting}
                  sx={{ py: 1.2 }}
                >
                  Hủy bỏ
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  disabled={submitting}
                  startIcon={submitting ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                  sx={{ py: 1.2, fontWeight: 600, boxShadow: 2 }}
                >
                  {submitting ? 'Đang lưu...' : 'Tạo công việc'}
                </Button>
              </Stack>

            </Stack>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}