// src/pages/SubjectsPage.jsx
import React, { useEffect, useState } from 'react';
import { getSubjects, createSubject, deleteSubject } from '../services/subjectService';

// --- 1. IMPORT SOCKET ---
import { socket } from '../services/socketService';
// ------------------------

// MUI Imports
import {
  Container, Grid, Paper, Typography, TextField, Button,
  Box, IconButton, Card, CardContent, Skeleton,
  Alert, Tooltip, Avatar
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

// Icons
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import SchoolIcon from '@mui/icons-material/School';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import SearchOffIcon from '@mui/icons-material/SearchOff';

// --- Helper: Tạo màu ngẫu nhiên cố định theo tên ---
function stringToColor(string) {
  let hash = 0;
  for (let i = 0; i < string.length; i++) {
    hash = string.charCodeAt(i) + ((hash << 5) - hash);
  }
  const c = (hash & 0x00ffffff).toString(16).toUpperCase();
  return '#' + '00000'.substring(0, 6 - c.length) + c;
}

export default function SubjectsPage() {
  const theme = useTheme();
  const [subjects, setSubjects] = useState([]);
  const [subjectName, setSubjectName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  // --- Fetch Data ---
  async function fetchSubjects() {
    // Chỉ hiện loading toàn màn hình nếu chưa có dữ liệu (lần đầu)
    // Để tránh nháy màn hình khi nhận sự kiện socket
    if (subjects.length === 0) setIsLoading(true);
    
    setMsg('');
    try {
      const list = await getSubjects();
      setSubjects(Array.isArray(list) ? list : []);
    } catch (e) {
      console.error('Lỗi tải danh sách môn:', e);
      setMsg('Không tải được danh sách môn học.');
      setSubjects([]); // Giữ data cũ nếu muốn, ở đây set rỗng an toàn
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    fetchSubjects();

    // --- 2. LẮNG NGHE SOCKET ---
    const handleUpdate = (payload) => {
      // Khi có sự kiện liên quan đến SUBJECT (Create/Delete/Update)
      if (payload.type === 'SUBJECT') {
        console.log("🔔 Subject update received:", payload);
        fetchSubjects(); // Tải lại danh sách
      }
    };

    if (socket) {
      socket.on('data_updated', handleUpdate);
    }

    const onVis = () => {
      if (document.visibilityState === 'visible') fetchSubjects();
    };
    document.addEventListener('visibilitychange', onVis);

    // Cleanup
    return () => {
      if (socket) {
        socket.off('data_updated', handleUpdate);
      }
      document.removeEventListener('visibilitychange', onVis);
    };
    // ---------------------------
  }, []); // Chỉ chạy 1 lần khi mount

  // --- Handlers ---
  async function onCreate(e) {
    e.preventDefault();
    const name = subjectName.trim();
    if (!name) return;

    setSaving(true);
    setMsg('');
    try {
      // Gọi API tạo
      const created = await createSubject({ subject_name: name });
      
      // Cập nhật UI ngay lập tức (Optimistic UI) cho mượt
      if (created && created.subject_id) {
        setSubjects((prev) => {
          const filtered = prev.filter((s) => s.subject_id !== created.subject_id);
          return [created, ...filtered];
        });
      } else {
        await fetchSubjects();
      }
      setSubjectName('');
    } catch (err) {
      setMsg(err?.response?.data?.message || 'Tạo môn học thất bại.');
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(id) {
    if (!window.confirm('Bạn có chắc muốn xoá môn học này? Các bài tập liên quan có thể bị ảnh hưởng.')) return;
    try {
      await deleteSubject(id);
      // Xóa ngay trên UI
      setSubjects((prev) => prev.filter((s) => s.subject_id !== id));
    } catch (e) {
      setMsg('Không thể xoá môn học.');
    }
  }

  // --- Render Loading ---
  if (isLoading) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
         <Box display="flex" alignItems="center" gap={2} mb={4}>
            <Skeleton variant="circular" width={40} height={40} />
            <Skeleton variant="text" width={200} height={40} />
         </Box>
         <Skeleton variant="rounded" height={80} sx={{ mb: 4 }} />
         <Grid container spacing={2}>
            {[1, 2, 3, 4, 5, 6].map(i => (
              <Grid item xs={12} sm={6} md={4} key={i}>
                <Skeleton variant="rounded" height={100} />
              </Grid>
            ))}
         </Grid>
      </Container>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#F4F6F8', py: 4, background: 'url(/images/greybackground.jpg)',
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      backgroundRepeat: 'no-repeat',
                      backgroundAttachment: 'fixed' }}>
      <Container maxWidth="md">
        
        {/* Header */}
        <Box display="flex" alignItems="center" gap={2} mb={3}>
          <Avatar sx={{ bgcolor: 'primary.main' }}>
            <MenuBookIcon />
          </Avatar>
          <Box>
            <Typography variant="h5" fontWeight={800} color="text.primary">
              Quản lý Môn học
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Danh sách các môn học và học phần của bạn
            </Typography>
          </Box>
        </Box>

        {/* Alert Message */}
        {msg && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setMsg('')}>
            {msg}
          </Alert>
        )}

        {/* Form Tạo Môn Học */}
        <Paper 
          elevation={0} 
          component="form" 
          onSubmit={onCreate}
          sx={{ 
            p: 2, mb: 4, 
            display: 'flex', gap: 2, 
            alignItems: 'center',
            border: '1px solid', borderColor: 'divider',
            borderRadius: 3,
            boxShadow: theme.shadows[1]
          }}
        >
          <TextField
            size="small"
            fullWidth
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            placeholder="Nhập tên môn học mới (VD: Toán cao cấp, Lịch sử...)"
            disabled={saving}
            sx={{ '& fieldset': { borderRadius: 2 } }}
          />
          <Button 
            type="submit" 
            variant="contained" 
            disabled={saving || !subjectName.trim()}
            startIcon={<AddIcon />}
            sx={{ px: 3, borderRadius: 2, whiteSpace: 'nowrap', height: 40 }}
          >
            {saving ? 'Đang lưu' : 'Thêm'}
          </Button>
        </Paper>

        {/* Danh sách Môn học Grid */}
        {subjects.length === 0 ? (
          <Box textAlign="center" py={6} sx={{ opacity: 0.7 }}>
             <SearchOffIcon sx={{ fontSize: 60, color: 'text.disabled', mb: 1 }} />
             <Typography variant="h6" color="text.secondary">Chưa có môn học nào</Typography>
             <Typography variant="body2" color="text.disabled">Hãy thêm môn học đầu tiên ở trên.</Typography>
          </Box>
        ) : (
          <Grid container spacing={2}>
            {subjects.map((s) => {
              // Tạo màu ngẫu nhiên cho icon dựa trên tên môn
              const iconColor = stringToColor(s.subject_name || 'Subject');
              
              return (
                <Grid item xs={12} sm={6} md={4} key={s.subject_id}>
                  <Card 
                    elevation={0}
                    sx={{ 
                      height: '100%',
                      borderRadius: 3,
                      border: '1px solid', borderColor: 'divider',
                      transition: 'all 0.2s',
                      '&:hover': { 
                        transform: 'translateY(-4px)', 
                        boxShadow: theme.shadows[4],
                        borderColor: 'primary.light'
                      }
                    }}
                  >
                    <CardContent sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', p: 2 }}>
                      <Box display="flex" alignItems="center" gap={1.5}>
                        <Avatar 
                          variant="rounded" 
                          sx={{ 
                            bgcolor: alpha(iconColor, 0.1), 
                            color: iconColor,
                            width: 42, height: 42 
                          }}
                        >
                          <AutoStoriesIcon fontSize="small" />
                        </Avatar>
                        <Box>
                          <Tooltip title={s.subject_name}>
                            <Typography variant="subtitle1" fontWeight={700} noWrap sx={{ maxWidth: 120 }}>
                              {s.subject_name}
                            </Typography>
                          </Tooltip>
                          <Typography variant="caption" color="text.secondary">
                             Môn học
                          </Typography>
                        </Box>
                      </Box>

                      <Tooltip title="Xoá môn học">
                        <IconButton 
                          size="small" 
                          onClick={() => onDelete(s.subject_id)}
                          sx={{ 
                            color: 'text.disabled',
                            '&:hover': { color: 'error.main', bgcolor: alpha(theme.palette.error.main, 0.1) } 
                          }}
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )}
      </Container>
    </Box>
  );
}