// src/pages/ExamsPage.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getExams, deleteExam } from '../services/examService';

// --- 1. IMPORT SOCKET ---
import { socket } from '../services/socketService';
// ------------------------

// Tag services
import {
  getTags,
  getTagsForExam,
  attachTagToExam,
  detachTagFromExam,
} from '../services/tagService';

// MUI Imports
import {
  Container, Grid, Card, CardContent, Typography, Button,
  Box, Chip, IconButton, Dialog, DialogTitle, DialogContent,
  DialogActions, FormControl, InputLabel, Select, MenuItem,
  Tooltip, Skeleton, Avatar
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

// Icons
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import AssignmentIcon from '@mui/icons-material/Assignment';
import RoomIcon from '@mui/icons-material/Room';

// Helper
const toArray = (x) =>
  Array.isArray(x) ? x : (Array.isArray(x?.data) ? x.data : (x?.data?.items ?? []));

const fmtDate = (d) => d ? new Date(d).toLocaleDateString('vi-VN') : '—';
const fmtTime = (t) => t ? String(t).slice(0, 5) : '—';

// ====== Component: Tag Chip ======
function TagChip({ tag, onRemove }) {
  const color = tag?.color_code || '#666';
  return (
    <Chip
      label={tag.tag_name}
      size="small"
      onDelete={onRemove}
      sx={{
        height: 24,
        fontSize: '0.75rem',
        borderColor: alpha(color, 0.3),
        color: color,
        backgroundColor: alpha(color, 0.1),
        '& .MuiChip-deleteIcon': { color: alpha(color, 0.7), '&:hover': { color } }
      }}
      variant="outlined"
    />
  );
}

// ====== Component: Exam Card ======
function ExamCard({ ex, allTags, onDelete }) {
  const theme = useTheme();
  const [tags, setTags] = useState([]);
  const [openPicker, setOpenPicker] = useState(false);
  const [selectedTagId, setSelectedTagId] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadTags() {
    try {
      const res = await getTagsForExam(ex.exam_id);
      setTags(toArray(res));
    } catch { setTags([]); }
  }

  useEffect(() => { loadTags(); }, [ex.exam_id]);

  async function handleAttach() {
    if (!selectedTagId) return;
    setBusy(true);
    try {
      await attachTagToExam(ex.exam_id, selectedTagId);
      await loadTags();
      setOpenPicker(false);
      setSelectedTagId('');
    } catch { alert('Gắn nhãn thất bại.'); } finally { setBusy(false); }
  }

  async function handleDetach(tagId) {
    setBusy(true);
    try {
      await detachTagFromExam(ex.exam_id, tagId);
      setTags(prev => prev.filter(t => t.tag_id !== tagId));
    } catch { alert('Tháo nhãn thất bại.'); } finally { setBusy(false); }
  }

  return (
    <Card
      variant="outlined"
      sx={{
        height: '100%',
        borderRadius: 3,
        transition: 'all 0.2s',
        border: '1px solid',
        borderColor: 'divider',
        display: 'flex',
        flexDirection: 'column',
        '&:hover': {
          borderColor: 'primary.light',
          boxShadow: theme.shadows[3],
          transform: 'translateY(-3px)'
        }
      }}
    >
      <CardContent sx={{ flex: 1, pb: 1 }}>
        {/* Header: Subject & Name */}
        <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
          <Box>
            <Typography variant="caption" color="primary.main" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
              {ex.subject_name || 'Môn học'} {ex.subject_code ? `(${ex.subject_code})` : ''}
            </Typography>
            <Typography variant="h6" fontWeight={700} sx={{ lineHeight: 1.3, mt: 0.5 }}>
              {ex.exam_name}
            </Typography>
          </Box>
          <Avatar sx={{ width: 40, height: 40, bgcolor: alpha(theme.palette.info.main, 0.1), color: 'info.main' }} variant="rounded">
            <AssignmentIcon />
          </Avatar>
        </Box>

        {/* Meta Info Grid */}
        <Box sx={{ bgcolor: '#f9fafb', p: 1.5, borderRadius: 2, mt: 2 }}>
          <Grid container spacing={1} rowSpacing={1.5}>
            <Grid item xs={6}>
              <Box display="flex" alignItems="center" gap={1}>
                <EventAvailableIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                <Typography variant="body2" fontWeight={500}>{fmtDate(ex.exam_date)}</Typography>
              </Box>
            </Grid>
            <Grid item xs={6}>
              <Box display="flex" alignItems="center" gap={1}>
                <AccessTimeIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                <Typography variant="body2">{fmtTime(ex.start_time)}</Typography>
              </Box>
            </Grid>
            <Grid item xs={12}>
              <Box display="flex" alignItems="center" gap={1}>
                <RoomIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                <Typography variant="body2" color="text.secondary">
                  {ex.room ? `Phòng: ${ex.room}` : 'Chưa có phòng'}
                  {ex.duration_minutes ? ` (${ex.duration_minutes} phút)` : ''}
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </Box>

        {/* Tags */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 2 }}>
          {tags.map(t => (
            <TagChip key={t.tag_id} tag={t} onRemove={() => handleDetach(t.tag_id)} />
          ))}
          <Chip
            icon={<AddIcon sx={{ fontSize: '14px !important' }} />}
            label="Tag"
            size="small"
            onClick={() => setOpenPicker(true)}
            sx={{ borderStyle: 'dashed', height: 24, fontSize: '0.75rem' }}
            variant="outlined"
          />
        </Box>
      </CardContent>

      {/* Actions Footer */}
      <Box sx={{ p: 2, pt: 0, display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
        <Tooltip title="Chỉnh sửa">
          <IconButton size="small" component={Link} to={`/exams/${ex.exam_id}/edit`}>
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Xóa kỳ thi">
          <IconButton size="small" color="error" onClick={() => onDelete(ex.exam_id)}>
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Dialog Picker */}
      <Dialog open={openPicker} onClose={() => setOpenPicker(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Gắn nhãn</DialogTitle>
        <DialogContent>
          <FormControl fullWidth sx={{ mt: 1 }}>
            <InputLabel size="small">Chọn nhãn</InputLabel>
            <Select
              value={selectedTagId}
              label="Chọn nhãn"
              onChange={(e) => setSelectedTagId(e.target.value)}
              size="small"
            >
              {allTags.map(tag => (
                <MenuItem key={tag.tag_id} value={tag.tag_id}>
                  <Box display="flex" alignItems="center" gap={1}>
                    <Box width={12} height={12} borderRadius="50%" bgcolor={tag.color_code || '#ccc'} />
                    {tag.tag_name}
                  </Box>
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenPicker(false)}>Huỷ</Button>
          <Button onClick={handleAttach} variant="contained" disabled={!selectedTagId || busy}>Lưu</Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}

export default function ExamsPage() {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [allTags, setAllTags] = useState([]);

  async function load() {
    try {
      // Chỉ hiện loading lần đầu để tránh nháy UI khi socket update
      if (exams.length === 0) setLoading(true);
      setMsg('');
      const rows = await getExams();
      setExams(Array.isArray(rows) ? rows : (rows?.data ?? []));
      const tagsRes = await getTags();
      const list = toArray(tagsRes);
      setAllTags([...list].sort((a, b) => (a.tag_name || '').localeCompare(b.tag_name || '')));
    } catch (e) {
      console.error(e);
      setMsg('Không tải được danh sách kỳ thi.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { 
    load(); 
    
    // --- 2. LẮNG NGHE SOCKET ---
    const handleUpdate = (payload) => {
      // Khi có sự kiện liên quan đến EXAM (Create/Update/Delete), tải lại danh sách
      if (payload.type === 'EXAM') {
        console.log("🔔 Exam update received:", payload);
        load();
      }
    };

    if (socket) {
      socket.on('data_updated', handleUpdate);
    }

    return () => {
      if (socket) {
        socket.off('data_updated', handleUpdate);
      }
    };
    // ---------------------------
  }, []);

  async function handleDelete(id) {
    if (!window.confirm('Xoá kỳ thi này?')) return;
    try {
      await deleteExam(id);
      // Tự động xóa khỏi state để UI nhanh hơn, sau đó socket sẽ confirm lại
      setExams(prev => prev.filter(e => e.exam_id !== id));
    } catch (e) {
      alert('Xoá thất bại.');
    }
  }

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box mb={4}><Skeleton width={200} height={40} /></Box>
        <Grid container spacing={3}>
          {[1, 2, 3].map(i => <Grid item xs={12} sm={6} md={4} key={i}><Skeleton variant="rounded" height={200} /></Grid>)}
        </Grid>
      </Container>
    );
  }

  return (
    <Box sx={{
      minHeight: '100vh', bgcolor: '#F4F6F8', py: 4, background: 'url(/images/greybackground.jpg)',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      backgroundAttachment: 'fixed'
    }}>
      <Container maxWidth="lg">
        {/* Header */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
          <Box>
            <Typography variant="h4" fontWeight={800} color="text.primary">Lịch thi</Typography>
            <Typography variant="body2" color="text.secondary">Quản lý các bài kiểm tra và kỳ thi sắp tới</Typography>
          </Box>
          <Button
            component={Link}
            to="/exams/new"
            variant="contained"
            startIcon={<AddIcon />}
            sx={{ borderRadius: 2, px: 3 }}
          >
            Tạo kỳ thi
          </Button>
        </Box>

        {msg && <Typography color="error" mb={2}>{msg}</Typography>}

        {/* Grid List */}
        {exams.length === 0 ? (
          <Box textAlign="center" py={8} sx={{ opacity: 0.6 }}>
            <EventAvailableIcon sx={{ fontSize: 60, color: 'text.disabled', mb: 1 }} />
            <Typography variant="h6">Chưa có lịch thi nào</Typography>
            <Typography variant="body2">Hãy lên lịch thi mới để không bị trễ deadline nhé!</Typography>
          </Box>
        ) : (
          <Grid container spacing={3}>
            {exams.map(ex => (
              <Grid item xs={12} sm={6} md={4} key={ex.exam_id}>
                <ExamCard ex={ex} allTags={allTags} onDelete={handleDelete} />
              </Grid>
            ))}
          </Grid>
        )}
      </Container>
    </Box>
  );
}