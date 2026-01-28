// src/pages/TaskDetailPage.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getTaskById, updateTask, deleteTask } from '../services/taskService';
import { getNotesForTask, createNoteForTask } from '../services/noteService';
import TagManager from '../components/TagManager';

// MUI Imports
import {
  Container, Grid, Paper, Typography, Button, Box,
  Chip, Divider, TextField, Stack, Avatar, IconButton,
  Tooltip, Skeleton, CircularProgress
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

// Icons
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import EventIcon from '@mui/icons-material/Event';
import SendIcon from '@mui/icons-material/Send';
import NotesIcon from '@mui/icons-material/Notes';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';

function TaskDetailPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const theme = useTheme();
  const taskIdNum = useMemo(() => Number(taskId), [taskId]);

  const [task, setTask] = useState(null);
  const [loadingTask, setLoadingTask] = useState(true);
  const [saving, setSaving] = useState(false);

  const [notes, setNotes] = useState([]);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [newNote, setNewNote] = useState('');
  const [tagVersion, setTagVersion] = useState(0);

  // ===== Load Task =====
  useEffect(() => {
    async function loadTask() {
      try {
        setLoadingTask(true);
        const res = await getTaskById(taskIdNum);
        const data = res?.data?.item || res?.data || null;
        setTask(data);
      } catch (e) {
        console.error('Lỗi khi lấy task:', e);
        setTask(null);
      } finally {
        setLoadingTask(false);
      }
    }
    if (!Number.isNaN(taskIdNum)) loadTask();
  }, [taskIdNum]);

  // ===== Load Notes =====
  async function refreshNotes() {
    try {
      setLoadingNotes(true);
      const res = await getNotesForTask(taskIdNum);
      setNotes(res?.data || []);
    } catch (e) {
      console.error('Lỗi khi tải notes:', e);
      setNotes([]);
    } finally {
      setLoadingNotes(false);
    }
  }
  useEffect(() => {
    if (!Number.isNaN(taskIdNum)) refreshNotes();
  }, [taskIdNum]);

  // ===== Toggle Completed =====
  async function toggleCompleted() {
    if (!task) return;
    try {
      setSaving(true);
      const res = await updateTask(taskIdNum, { is_completed: !task.is_completed });
      const data = res?.data?.item || res?.data || null;
      setTask(data);
    } catch (e) {
      alert('Cập nhật trạng thái thất bại.');
    } finally {
      setSaving(false);
    }
  }

  // ===== Delete Task =====
  async function onDelete() {
    if (!window.confirm('CẢNH BÁO: Bạn có chắc chắn muốn xoá công việc này?')) return;
    try {
      await deleteTask(taskIdNum);
      navigate('/dashboard');
    } catch (e) {
      alert('Xoá thất bại.');
    }
  }

  // ===== Add Note =====
  async function onAddNote(e) {
    e.preventDefault();
    const content = newNote.trim();
    if (!content) return;
    try {
      setSaving(true);
      await createNoteForTask(taskIdNum, { content });
      setNewNote('');
      await refreshNotes();
    } catch (e) {
      alert('Thêm ghi chú thất bại.');
    } finally {
      setSaving(false);
    }
  }

  if (loadingTask) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Skeleton width={120} height={40} sx={{ mb: 2 }} />
        <Grid container spacing={3}>
          <Grid item xs={12} md={8}><Skeleton variant="rounded" height={300} /></Grid>
          <Grid item xs={12} md={4}><Skeleton variant="rounded" height={300} /></Grid>
        </Grid>
      </Container>
    );
  }

  if (!task) return (
    <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
      <Typography variant="h6" color="text.secondary">Không tìm thấy công việc hoặc đã bị xóa.</Typography>
    </Box>
  );

  const dueDateStr = task?.due_date ? new Date(task.due_date).toLocaleDateString('vi-VN') : 'Không có hạn';
  const isOverdue = !task.is_completed && task.due_date && new Date(task.due_date) < new Date();

  return (
    <Box sx={{
      bgcolor: '#F4F6F8', minHeight: '100vh', py: 4, background: 'url(/images/greybackground.jpg)',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      backgroundAttachment: 'fixed'
    }}>
      <Container maxWidth="lg">
        {/* Header Navigation */}
        <Box mb={3} display="flex" alignItems="center" justifyContent="space-between">
          <Button
            component={Link}
            to="/dashboard"
            startIcon={<ArrowBackIcon />}
            sx={{ color: 'text.secondary', textTransform: 'none' }}
          >
            Quay lại Dashboard
          </Button>

          <Button
            color="error"
            startIcon={<DeleteOutlineIcon />}
            onClick={onDelete}
            sx={{ textTransform: 'none' }}
          >
            Xoá công việc
          </Button>
        </Box>

        <Grid container spacing={3}>
          {/* LEFT COLUMN: Main Info & Notes */}
          <Grid item xs={12} md={8}>

            {/* Main Info Card */}
            <Paper elevation={0} sx={{ p: 4, borderRadius: 3, mb: 3, border: '1px solid', borderColor: 'divider' }}>
              <Box display="flex" alignItems="flex-start" gap={2} mb={2}>
                {/* Status Icon */}
                <Box sx={{ mt: 0.5 }}>
                  {task.is_completed ? (
                    <CheckCircleIcon color="success" sx={{ fontSize: 32 }} />
                  ) : (
                    <RadioButtonUncheckedIcon color={isOverdue ? "error" : "action"} sx={{ fontSize: 32 }} />
                  )}
                </Box>
                <Box flex={1}>
                  <Typography variant="h5" fontWeight={700} sx={{
                    textDecoration: task.is_completed ? 'line-through' : 'none',
                    color: task.is_completed ? 'text.secondary' : 'text.primary',
                    mb: 1
                  }}>
                    {task.task_title}
                  </Typography>
                  <Box display="flex" gap={1}>
                    <Chip
                      label={task.is_completed ? "Đã hoàn thành" : "Đang thực hiện"}
                      color={task.is_completed ? "success" : "default"}
                      size="small"
                      variant={task.is_completed ? "filled" : "outlined"}
                    />
                    {isOverdue && <Chip label="Đã quá hạn" color="error" size="small" />}
                  </Box>
                </Box>
              </Box>

              <Divider sx={{ my: 3 }} />

              <Typography variant="subtitle2" color="text.secondary" gutterBottom>MÔ TẢ CÔNG VIỆC</Typography>
              <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', color: 'text.primary', minHeight: 60 }}>
                {task.task_description || '(Chưa có mô tả chi tiết)'}
              </Typography>
            </Paper>

            {/* Notes Section */}
            {/* <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
              <Box display="flex" alignItems="center" gap={1} mb={3}>
                <NotesIcon color="action" />
                <Typography variant="h6" fontWeight={700}>Thảo luận & Ghi chú</Typography>
              </Box> */}

              {/* List Notes */}
              {/* <Box sx={{ maxHeight: 400, overflowY: 'auto', mb: 3, pr: 1 }}>
                {loadingNotes ? (
                  <Box textAlign="center" py={2}><CircularProgress size={24} /></Box>
                ) : notes.length === 0 ? (
                  <Typography variant="body2" color="text.secondary" textAlign="center" py={2}>
                    Chưa có ghi chú nào. Hãy thêm ghi chú đầu tiên!
                  </Typography>
                ) : (
                  <Stack spacing={2}>
                    {notes.map((n) => (
                      <Box key={n.note_id} display="flex" gap={2}>
                        <Avatar sx={{ width: 32, height: 32, bgcolor: theme.palette.primary.light, fontSize: 14 }}>U</Avatar>
                        <Box sx={{ flex: 1 }}>
                          <Box sx={{ bgcolor: alpha(theme.palette.primary.main, 0.08), p: 2, borderRadius: 2 }}>
                            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{n.content}</Typography>
                          </Box>
                          <Typography variant="caption" color="text.secondary" sx={{ ml: 1, mt: 0.5, display: 'block' }}>
                            {n.created_at ? new Date(n.created_at).toLocaleString('vi-VN') : ''}
                          </Typography>
                        </Box>
                      </Box>
                    ))}
                  </Stack>
                )}
              </Box> */}

              {/* Input New Note */}
              {/* <form onSubmit={onAddNote}>
                <Box display="flex" gap={2} alignItems="flex-start">
                  <Avatar sx={{ width: 32, height: 32 }} />
                  <TextField
                    fullWidth
                    multiline
                    minRows={2}
                    placeholder="Viết ghi chú..."
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    disabled={saving}
                    sx={{
                      '& .MuiOutlinedInput-root': { borderRadius: 2 }
                    }}
                  />
                  <IconButton
                    color="primary"
                    type="submit"
                    disabled={saving || !newNote.trim()}
                    sx={{ mt: 1, bgcolor: alpha(theme.palette.primary.main, 0.1), '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.2) } }}
                  >
                    {saving ? <CircularProgress size={20} /> : <SendIcon />}
                  </IconButton>
                </Box>
              </form>
            </Paper> */}
          </Grid>

          {/* RIGHT COLUMN: Sidebar Actions */}
          <Grid item xs={12} md={4}>
            <Stack spacing={3}>

              {/* Status & Actions Card */}
              <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom fontWeight={700}>TRẠNG THÁI</Typography>
                <Button
                  fullWidth
                  variant={task.is_completed ? "outlined" : "contained"}
                  color={task.is_completed ? "inherit" : "primary"}
                  onClick={toggleCompleted}
                  disabled={saving}
                  startIcon={task.is_completed ? <RadioButtonUncheckedIcon /> : <CheckCircleIcon />}
                  sx={{ mb: 3, py: 1.2, borderRadius: 2, boxShadow: task.is_completed ? 0 : 2 }}
                >
                  {task.is_completed ? 'Đánh dấu chưa xong' : 'Đánh dấu hoàn thành'}
                </Button>

                <Divider sx={{ mb: 2 }} />

                <Box display="flex" alignItems="center" gap={1.5} mb={1}>
                  <EventIcon color="action" />
                  <Box>
                    <Typography variant="caption" display="block" color="text.secondary">Hạn chót</Typography>
                    <Typography variant="body2" fontWeight={600} color={isOverdue ? "error" : "text.primary"}>
                      {dueDateStr}
                    </Typography>
                  </Box>
                </Box>
              </Paper>

              {/* Tags Card */}
              <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
                <Box display="flex" alignItems="center" gap={1} mb={2}>
                  <LocalOfferIcon color="action" fontSize="small" />
                  <Typography variant="subtitle2" fontWeight={700} color="text.secondary">NHÃN (TAGS)</Typography>
                </Box>
                {/* Giữ nguyên TagManager, chỉ bọc style */}
                <Box>
                  <TagManager
                    taskId={taskIdNum}
                    onChanged={() => setTagVersion(v => v + 1)}
                    key={tagVersion}
                  />
                </Box>
              </Paper>

            </Stack>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}

export default TaskDetailPage;