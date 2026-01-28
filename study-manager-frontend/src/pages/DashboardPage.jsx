// src/pages/Dashboard.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getTasksList, deleteTask } from '../services/taskService';
import { useFocus } from '../contexts/FocusContext';

// --- 1. IMPORT CÁC SERVICE QUAN TRỌNG ---
import useAuthStore from '../stores/authStore';
import { socket } from '../services/socketService';
// ---------------------------------------

// Tag services
import {
  getTags,
  getTagsForTask,
  attachTagToTask,
  detachTagFromTask,
} from '../services/tagService';

// MUI Imports
import {
  Container, Grid, Paper, Typography, Button, Box, Chip, Stack, Divider,
  IconButton, Dialog, DialogTitle, DialogContent,
  DialogActions, FormControl, InputLabel, Select, MenuItem,
  Tooltip, Skeleton, Avatar
} from '@mui/material';
import { useTheme, alpha } from '@mui/material/styles';

// Icons
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import UpcomingIcon from '@mui/icons-material/Upcoming';
import AssignmentIcon from '@mui/icons-material/Assignment';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import TimerIcon from '@mui/icons-material/Timer';
import ReplayIcon from '@mui/icons-material/Replay';

// ====== Helpers (Giữ nguyên) ======
const toArray = (x) => Array.isArray(x) ? x : (Array.isArray(x?.data) ? x.data : (x?.data?.items ?? []));
const ymd = (d) => {
  if (!d) return '';
  const dt = (d instanceof Date) ? d : new Date(d);
  if (Number.isNaN(+dt)) return '';
  return dt.toISOString().slice(0, 10);
};
const todayStr = () => ymd(new Date());
const addDays = (base, n) => { const d = new Date(base); d.setDate(d.getDate() + n); return d; };

// ====== Component: Tag Chip (Giữ nguyên) ======
function TagChip({ tag, onRemove }) {
  const color = tag?.color_code || '#666';
  return (
    <Chip
      label={tag.tag_name} size="small" onDelete={onRemove}
      sx={{ height: 24, fontSize: '0.75rem', borderColor: alpha(color, 0.3), color: color, backgroundColor: alpha(color, 0.1), '& .MuiChip-deleteIcon': { color: alpha(color, 0.7), '&:hover': { color } } }} variant="outlined" icon={<LocalOfferOutlinedIcon style={{ color, fontSize: 16 }} />}
    />
  );
}

// ====== Component: Focus Timer Mini (Giữ nguyên) ======
function FocusTimerMini() {
  const theme = useTheme();
  const { mode, timeLeft, isRunning, startTimer, pauseTimer, resetTimer, totalDuration } = useFocus();
  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };
  const progress = ((totalDuration - timeLeft) / totalDuration) * 100;
  const phaseLabel = mode === 'work' ? 'Work' : (mode === 'short' ? 'Short Break' : 'Long Break');

  return (
    <Paper elevation={0} sx={{ p: 3, borderRadius: 3, background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 100%)`, color: '#fff', mb: 0, position: 'relative', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}>
      <Box sx={{ position: 'absolute', top: -20, right: -20, width: 100, height: 100, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.1)' }} />
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
        <Box display="flex" alignItems="center" gap={1}><TimerIcon sx={{ opacity: 0.8 }} /><Typography variant="subtitle2" fontWeight={600} sx={{ opacity: 0.9 }}>FOCUS MODE</Typography></Box>
        <Chip label={phaseLabel} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff', fontWeight: 700, height: 20, fontSize: '0.7rem', border: 'none' }} />
      </Box>
      <Box display="flex" alignItems="center" justifyContent="space-between">
        <Typography variant="h3" fontWeight={700} sx={{ fontFamily: 'monospace', letterSpacing: -1 }}>{formatTime(timeLeft)}</Typography>
        <Box display="flex" gap={1}>
          <IconButton onClick={resetTimer} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff', width: 36, height: 36, '&:hover': { bgcolor: 'rgba(255,255,255,0.4)' } }}><ReplayIcon fontSize="small" /></IconButton>
          <IconButton onClick={isRunning ? pauseTimer : startTimer} sx={{ bgcolor: '#fff', color: theme.palette.primary.main, width: 48, height: 48, boxShadow: '0 4px 12px rgba(0,0,0,0.15)', '&:hover': { bgcolor: 'rgba(255,255,255,0.9)' } }}>{isRunning ? <PauseIcon /> : <PlayArrowIcon />}</IconButton>
        </Box>
      </Box>
      <Box sx={{ mt: 2, bgcolor: 'rgba(0,0,0,0.2)', height: 4, borderRadius: 2, overflow: 'hidden' }}><Box sx={{ width: `${progress}%`, height: '100%', bgcolor: '#fff', transition: 'width 1s linear' }} /></Box>
      <Box mt={2} textAlign="center"><Link to="/focus" style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.8rem', textDecoration: 'none' }}>Mở toàn màn hình &rarr;</Link></Box>
    </Paper>
  );
}

// ====== Component: Task Row (Giữ nguyên) ======
function TaskRow({ task, allTags, onDelete }) {
  const theme = useTheme();
  const [tags, setTags] = useState([]);
  const [openPicker, setOpenPicker] = useState(false);
  const [selectedTagId, setSelectedTagId] = useState('');
  const [busy, setBusy] = useState(false);
  async function loadTaskTags() { try { const res = await getTagsForTask(task.task_id); setTags(toArray(res)); } catch { setTags([]); } }
  useEffect(() => { loadTaskTags(); }, [task.task_id]);
  async function handleAttach() { if (!selectedTagId) return; setBusy(true); try { await attachTagToTask(task.task_id, selectedTagId); await loadTaskTags(); setOpenPicker(false); setSelectedTagId(''); } catch { alert('Gắn nhãn thất bại.'); } finally { setBusy(false); } }
  async function handleDetach(tagId) { setBusy(true); try { await detachTagFromTask(task.task_id, tagId); setTags(prev => prev.filter(t => t.tag_id !== tagId)); } catch { alert('Tháo nhãn thất bại.'); } finally { setBusy(false); } }
  const due = task.due_date ? ymd(task.due_date) : '';
  const isOverdue = !task.is_completed && due && due < todayStr();
  return (
    <Paper elevation={0} sx={{ p: 2, mb: 1.5, border: `1px solid ${theme.palette.divider}`, borderRadius: 3, transition: 'all 0.2s', '&:hover': { boxShadow: theme.shadows[2], borderColor: 'transparent', bgcolor: '#fff' } }}>
      <Grid container spacing={2} alignItems="center">
        <Grid item xs={12} sm={7} md={8}>
          <Box display="flex" alignItems="flex-start" gap={1.5}>
            <Box sx={{ mt: 0.5 }}>{task.is_completed ? <CheckCircleIcon color="success" /> : isOverdue ? <WarningAmberIcon color="error" /> : <Box sx={{ width: 24, height: 24, borderRadius: '50%', border: '2px solid #ddd' }} />}</Box>
            <Box sx={{ flex: 1 }}>
              <Link to={`/tasks/${task.task_id}`} style={{ textDecoration: 'none', color: 'inherit' }}><Typography variant="subtitle1" fontWeight={600} sx={{ textDecoration: task.is_completed ? 'line-through' : 'none', color: task.is_completed ? 'text.secondary' : 'text.primary', wordBreak: 'break-word' }}>{task.task_title}</Typography></Link>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>{tags.map(t => <TagChip key={t.tag_id} tag={t} onRemove={() => handleDetach(t.tag_id)} />)}<Chip icon={<AddIcon sx={{ fontSize: '14px !important' }} />} label="Tag" onClick={() => setOpenPicker(true)} size="small" variant="outlined" sx={{ height: 24, borderStyle: 'dashed', fontSize: '0.7rem', cursor: 'pointer' }} /></Box>
            </Box>
          </Box>
        </Grid>
        <Grid item xs={12} sm={5} md={4}>
          <Box display="flex" alignItems="center" justifyContent={{ xs: 'flex-start', sm: 'flex-end' }} gap={2}>
            <Box textAlign={{ xs: 'left', sm: 'right' }}><Typography variant="caption" display="block" color="text.secondary">Hạn chót</Typography><Typography variant="body2" fontWeight={500} color={isOverdue ? 'error.main' : 'text.primary'}>{due ? due.split('-').reverse().join('/') : '—'}</Typography></Box>
            <Divider orientation="vertical" flexItem />
            <Tooltip title="Xóa công việc"><IconButton size="small" color="error" onClick={() => onDelete(task.task_id)} sx={{ bgcolor: alpha(theme.palette.error.main, 0.1) }}><DeleteOutlineIcon fontSize="small" /></IconButton></Tooltip>
          </Box>
        </Grid>
      </Grid>
      <Dialog open={openPicker} onClose={() => setOpenPicker(false)} maxWidth="xs" fullWidth><DialogTitle>Thêm nhãn</DialogTitle><DialogContent><FormControl fullWidth sx={{ mt: 1 }}><InputLabel size="small">Chọn nhãn</InputLabel><Select size="small" value={selectedTagId} label="Chọn nhãn" onChange={(e) => setSelectedTagId(e.target.value)}>{allTags.map(tag => <MenuItem key={tag.tag_id} value={tag.tag_id}><Box display="flex" alignItems="center" gap={1}><Box width={12} height={12} borderRadius="50%" bgcolor={tag.color_code || '#ccc'} />{tag.tag_name}</Box></MenuItem>)}</Select></FormControl></DialogContent><DialogActions><Button onClick={() => setOpenPicker(false)}>Huỷ</Button><Button onClick={handleAttach} variant="contained" disabled={!selectedTagId || busy}>Lưu</Button></DialogActions></Dialog>
    </Paper>
  );
}

// ====== Component: Stat Card (Giữ nguyên) ======
function StatCard({ label, value, icon, color, subtext }) {
  return (
    <Paper elevation={0} sx={{ p: 3, height: '100%', borderRadius: 3, background: `linear-gradient(135deg, #fff 0%, ${alpha(color, 0.04)} 100%)`, border: '1px solid', borderColor: 'divider', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', transition: 'transform 0.2s', '&:hover': { transform: 'translateY(-4px)', borderColor: alpha(color, 0.3) } }}>
      <Box display="flex" justifyContent="space-between" alignItems="flex-start"><Box><Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ mb: 0.5, letterSpacing: 0.5 }}>{label.toUpperCase()}</Typography><Typography variant="h4" fontWeight={800} sx={{ color: color }}>{value}</Typography></Box><Avatar sx={{ bgcolor: alpha(color, 0.1), color: color, width: 48, height: 48 }} variant="rounded">{icon}</Avatar></Box>{subtext && <Typography variant="caption" sx={{ mt: 2, display: 'block', color: 'text.secondary' }}>{subtext}</Typography>}
    </Paper>
  );
}

// ====== Component: Quick List (Giữ nguyên) ======
function QuickList({ title, items = [], icon }) {
  const top5 = (items || []).slice(0, 5);
  return (
    <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
      <Box display="flex" alignItems="center" gap={1} mb={2}>{icon}<Typography variant="h6" fontWeight={700}>{title}</Typography></Box>
      {top5.length === 0 ? <Box py={4} textAlign="center"><Typography variant="body2" color="text.disabled">Trống</Typography></Box> : <Stack spacing={1.5}>{top5.map(t => <Box key={t.task_id} display="flex" alignItems="center" justifyContent="space-between" sx={{ p: 1.5, bgcolor: alpha('#000', 0.02), borderRadius: 2, '&:hover': { bgcolor: alpha('#000', 0.04) } }}><Link to={`/tasks/${t.task_id}`} style={{ textDecoration: 'none', overflow: 'hidden', flex: 1, marginRight: 8 }}><Typography variant="body2" fontWeight={600} color="text.primary" noWrap>{t.task_title}</Typography></Link><Chip label={t.due_date ? ymd(t.due_date).slice(5).replace('-', '/') : '--'} size="small" sx={{ height: 22, fontSize: '0.7rem', borderRadius: 1, fontWeight: 600 }} /></Box>)}</Stack>}
    </Paper>
  );
}

// ====== Component: Filter Pill (Giữ nguyên) ======
function FilterPill({ value, label, current, onClick }) {
  const active = current === value;
  return (
    <Button onClick={() => onClick(value)} variant={active ? "contained" : "text"} color={active ? "primary" : "inherit"} sx={{ borderRadius: 50, px: 3, textTransform: 'none', bgcolor: active ? 'primary.main' : 'transparent', color: active ? '#fff' : 'text.secondary', fontWeight: active ? 600 : 500, boxShadow: active ? 2 : 0, '&:hover': { bgcolor: active ? 'primary.dark' : alpha('#000', 0.05) } }}>{label}</Button>
  );
}

export default function DashboardPage() {
  const theme = useTheme();
  const { user } = useAuthStore(); 
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [allTags, setAllTags] = useState([]);
  const [filter, setFilter] = useState('all');

  // Load dữ liệu ban đầu
  useEffect(() => {
    fetchAll();
  }, []);

  // --- 2. LẮNG NGHE SOCKET ---
  useEffect(() => {
    const handleUpdate = (payload) => {
      // Nếu có sự kiện liên quan đến TASK hoặc TAG -> Load lại dashboard
      if (payload.type === 'TASK' || payload.type === 'TAG') {
        console.log("🔔 Dashboard update received:", payload);
        fetchAll(); // Hàm load lại dữ liệu (tự động cập nhật giao diện)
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
  }, []);
  // ---------------------------

  async function fetchAll() {
    try {
      // Chỉ hiện loading lần đầu
      if (tasks.length === 0) setIsLoading(true);
      
      const items = await getTasksList();
      setTasks(Array.isArray(items) ? items : []);
      const resTags = await getTags();
      const list = toArray(resTags);
      setAllTags([...list].sort((a, b) => (a.tag_name || '').localeCompare(b.tag_name || '')));
    } catch (error) {
      console.error(error);
      setTasks([]);
    } finally {
      setIsLoading(false);
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa công việc này?')) return;
    try {
      await deleteTask(id);
      // Tương tự, ta xóa nóng trên UI để phản hồi nhanh
      setTasks(prev => prev.filter(t => t.task_id !== id));
    } catch { alert('Xóa thất bại.'); }
  };

  // ... (Phần logic phân loại, chart data, filteredTasks giữ nguyên) ...
  const tToday = todayStr();
  const tPlus7 = ymd(addDays(new Date(), 7));
  const open = useMemo(() => tasks.filter(t => !t.is_completed), [tasks]);
  const completed = useMemo(() => tasks.filter(t => !!t.is_completed), [tasks]);
  const withDueOpen = useMemo(() => open.filter(t => !!t.due_date && ymd(t.due_date)), [open]);
  const overdue = useMemo(() => withDueOpen.filter(t => ymd(t.due_date) < tToday), [withDueOpen, tToday]);
  const dueToday = useMemo(() => withDueOpen.filter(t => ymd(t.due_date) === tToday), [withDueOpen, tToday]);
  const upcoming = useMemo(() => withDueOpen.filter(t => ymd(t.due_date) > tToday && ymd(t.due_date) <= tPlus7), [withDueOpen, tToday, tPlus7]);
  const noDue = useMemo(() => open.filter(t => !t.due_date), [open]);
  const next7 = Array.from({ length: 7 }, (_, i) => ymd(addDays(new Date(), i)));
  const histogram = next7.map(d => withDueOpen.filter(t => ymd(t.due_date) === d).length);
  const maxBar = Math.max(1, ...histogram);
  const filteredTasks = useMemo(() => {
    const map = { overdue, today: dueToday, upcoming, completed, nodue: noDue };
    return map[filter] || tasks;
  }, [filter, tasks, overdue, dueToday, upcoming, completed, noDue]);

  // ... (Phần Loading Skeleton và render JSX giữ nguyên) ...
  if (isLoading) {
    return (
      <Container maxWidth={false} sx={{ py: 4, px: { xs: 2, md: 4, lg: 6 } }}>
        <Box display="flex" justifyContent="space-between" mb={4}>
          <Skeleton width={200} height={50} />
          <Skeleton width={150} height={50} />
        </Box>
        <Grid container spacing={3}>
          {[1, 2, 3, 4].map(i => <Grid item xs={12} sm={6} md={3} key={i}><Skeleton variant="rounded" height={140} /></Grid>)}
        </Grid>
        <Skeleton variant="rounded" height={300} sx={{ mt: 4 }} />
      </Container>
    );
  }

  return (
    <Box sx={{
      minHeight: '100vh',
       bgcolor: '#F4F6F8',
       //bgcolor: 'red',
        py: 4, 
        background: 'url(/images/greybackground.jpg)',
      backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat', backgroundAttachment: 'fixed'
    }}>
      <Container maxWidth={false} sx={{ px: { xs: 2, md: 4, lg: 6 } }}>
        {/* Header */}
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={4} flexWrap="wrap" gap={2}>
          <Box>
            <Typography variant="h4" fontWeight={800} color="text.primary">Dashboard</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Tổng quan công việc & tiến độ</Typography>
          </Box>
          <Stack direction="row" spacing={1.5}>
            <Button startIcon={<RefreshIcon />} onClick={fetchAll} sx={{ color: 'text.secondary', textTransform: 'none' }}>Làm mới</Button>
            <Button component={Link} to="/tasks/new" variant="contained" startIcon={<AddIcon />} sx={{ borderRadius: 2, px: 3, textTransform: 'none', boxShadow: 3 }}>Tạo mới</Button>
          </Stack>
        </Box>

        {/* KPI Section */}
        <Grid container spacing={3} mb={4}>
          <Grid item xs={12} sm={6} md={3} xl={3}><StatCard label="Tổng công việc" value={tasks.length} icon={<AssignmentIcon />} color={theme.palette.primary.main} subtext={`${completed.length} đã hoàn thành`} /></Grid>
          <Grid item xs={12} sm={6} md={3} xl={3}><StatCard label="Cần làm ngay" value={overdue.length} icon={<WarningAmberIcon />} color={theme.palette.error.main} subtext="Công việc quá hạn" /></Grid>
          <Grid item xs={12} sm={6} md={3} xl={3}><StatCard label="Hôm nay" value={dueToday.length} icon={<CalendarTodayIcon />} color={theme.palette.warning.main} subtext="Đến hạn hôm nay" /></Grid>
          <Grid item xs={12} sm={6} md={3} xl={3}><StatCard label="Hoàn thành" value={completed.length} icon={<AssignmentTurnedInIcon />} color={theme.palette.success.main} subtext="Tất cả thời gian" /></Grid>
        </Grid>

        {/* Main Content Grid */}
        <Grid container spacing={3}>
          {/* Left Column */}
          <Grid item xs={12} lg={8} xl={9}>
            {/* Chart */}
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, mb: 4, border: '1px solid', borderColor: 'divider' }}>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                <Typography variant="h6" fontWeight={700}>Dự báo 7 ngày tới</Typography>
                <Chip label="Tuần này" size="small" color="primary" variant="soft" />
              </Box>
              <Box display="flex" alignItems="flex-end" justifyContent="space-between" height={160} sx={{ px: { xs: 0, md: 4 } }}>
                {histogram.map((cnt, i) => {
                  const h = Math.round((cnt / maxBar) * 120);
                  const dstr = next7[i];
                  const isToday = i === 0;
                  return (
                    <Tooltip key={dstr} title={`${dstr}: ${cnt} việc`} placement="top" arrow>
                      <Box display="flex" flexDirection="column" alignItems="center" sx={{ width: '100%', cursor: 'pointer' }}>
                        <Box sx={{ width: { xs: 16, sm: 32, xl: 48 }, height: Math.max(h, 4), bgcolor: isToday ? theme.palette.secondary.main : theme.palette.primary.main, borderRadius: '8px 8px 4px 4px', opacity: 0.8, transition: 'all 0.3s', '&:hover': { opacity: 1, transform: 'scaleY(1.1)' } }} />
                        <Typography variant="caption" color={isToday ? 'text.primary' : 'text.secondary'} fontWeight={isToday ? 700 : 400} sx={{ mt: 1.5 }}>{isToday ? 'Hôm nay' : dstr.slice(5).replace('-', '/')}</Typography>
                      </Box>
                    </Tooltip>
                  );
                })}
              </Box>
            </Paper>

            {/* Task Filters & List */}
            <Box mb={3} display="flex" gap={1} overflow="auto" pb={1} sx={{ '::-webkit-scrollbar': { display: 'none' } }}>
              <FilterPill value="all" label="Tất cả" current={filter} onClick={setFilter} />
              <FilterPill value="today" label="Hôm nay" current={filter} onClick={setFilter} />
              <FilterPill value="upcoming" label="Sắp tới" current={filter} onClick={setFilter} />
              <FilterPill value="overdue" label="Quá hạn" current={filter} onClick={setFilter} />
              <FilterPill value="completed" label="Đã xong" current={filter} onClick={setFilter} />
            </Box>

            <Box>
              {filteredTasks.length === 0 ? (
                <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 3, borderStyle: 'dashed', borderColor: 'divider', bgcolor: 'transparent' }} elevation={0}>
                  <UpcomingIcon sx={{ fontSize: 64, color: 'action.disabled', mb: 2, opacity: 0.5 }} />
                  <Typography variant="h6" color="text.secondary">Không có công việc nào</Typography>
                  <Typography variant="body2" color="text.disabled">Thử thay đổi bộ lọc hoặc tạo công việc mới</Typography>
                </Paper>
              ) : (
                filteredTasks.map(t => <TaskRow key={t.task_id} task={t} allTags={allTags} onDelete={handleDelete} />)
              )}
            </Box>
          </Grid>

          {/* Right Column */}
          <Grid item xs={12} lg={4} xl={3}>
            <Stack spacing={3} sx={{ position: 'sticky', top: 24 }}>
              <FocusTimerMini />
              <QuickList title="Cần xử lý ngay" icon={<WarningAmberIcon color="error" />} items={[...overdue, ...dueToday]} />
              <QuickList title="Sắp tới hạn (7 ngày)" icon={<UpcomingIcon color="info" />} items={upcoming} />
            </Stack>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}