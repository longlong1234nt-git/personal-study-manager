// src/pages/FocusTimerPage.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
// Import Context
import { useFocus } from '../contexts/FocusContext';
import { getTasks } from '../services/taskService';
import { getSubjects } from '../services/subjectService';
import { getTodaySessions } from '../services/focusService';

// ... (Giữ nguyên các import MUI và Icons) ...
import {
  Container, Grid, Paper, Typography, Button, Box,
  IconButton, CircularProgress, TextField, MenuItem,
  Dialog, DialogTitle, DialogContent, DialogActions,
  Switch, FormControlLabel, Stack, Divider, Chip, useTheme
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import SkipNextIcon from '@mui/icons-material/SkipNext';
import ReplayIcon from '@mui/icons-material/Replay';
import SettingsIcon from '@mui/icons-material/Settings';
import DashboardIcon from '@mui/icons-material/Dashboard';
import HistoryIcon from '@mui/icons-material/History';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';

// Helper padding
const pad = (n) => String(n).padStart(2, '0');

export default function FocusTimerPage() {
  const theme = useTheme();
  // LẤY TOÀN BỘ STATE TỪ CONTEXT
  const { 
    cfg, setCfg, 
    mode, switchMode, 
    timeLeft, isRunning, 
    startTimer, pauseTimer, resetTimer, skipTimer, 
    cycle, totalDuration 
  } = useFocus();

  const [openSettings, setOpenSettings] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [today, setToday] = useState({ list: [], total: 0 });
  
  // Local state cho Dropdown (Chỉ để hiển thị, logic log thực tế nằm ở Context hoặc cần cập nhật context để lưu selectedTask)
  const [selectedTask, setSelectedTask] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');

  // Load dữ liệu bổ trợ (Tasks, Subjects, History)
  useEffect(() => {
    (async () => {
      try {
        const [tData, sData, hData] = await Promise.all([
            getTasks({}), 
            getSubjects(),
            getTodaySessions()
        ]);
        setTasks(Array.isArray(tData?.data) ? tData.data : []);
        setSubjects(sData || []);
        
        // Xử lý history
        const list = Array.isArray(hData?.data) ? hData.data : [];
        const total = list.reduce((acc, r) => acc + (r.duration_minutes || 0), 0);
        setToday({ list, total });
      } catch (e) { console.error(e); }
    })();
  }, [cycle]); // Reload history khi cycle thay đổi (tức là vừa xong 1 phiên)

  // UI Constants
  const mm = Math.floor(timeLeft / 60);
  const ss = timeLeft % 60;
  const progress = ((totalDuration - timeLeft) / totalDuration) * 100;

  const getPhaseColor = () => {
    switch(mode) {
      case 'work': return theme.palette.primary.main;
      case 'short': return theme.palette.success.main;
      case 'long': return theme.palette.warning.main;
      default: return theme.palette.primary.main;
    }
  };
  const phaseColor = getPhaseColor();

  const phaseLabels = {
    work: 'TẬP TRUNG',
    short: 'NGHỈ NGẮN',
    long: 'NGHỈ DÀI'
  };

  return (
    <Box sx={{ bgcolor: '#aac2daff', minHeight: '100vh', py: 4 ,
      background: 'url(/images/greybackground.jpg)',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      backgroundAttachment: 'fixed'
    }}>
      <Container maxWidth="lg">
        
        {/* Top Bar */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
           <Button component={Link} to="/dashboard" startIcon={<DashboardIcon />} sx={{ color: 'text.secondary' }}>
             Dashboard
           </Button>
           <IconButton onClick={() => setOpenSettings(true)} color="primary">
             <SettingsIcon />
           </IconButton>
        </Box>

        <Grid container spacing={4}>
          
          {/* LEFT: TIMER SECTION */}
          <Grid item xs={12} md={7} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
             
             {/* Phase Tabs */}
             <Paper elevation={0} sx={{ p: 0.5, borderRadius: 10, bgcolor: '#e0e0e0', display: 'inline-flex', mb: 4 }}>
               {['work', 'short', 'long'].map((p) => (
                 <Button
                   key={p}
                   onClick={() => switchMode(p)}
                   sx={{
                     borderRadius: 8, px: 3, textTransform: 'none',
                     bgcolor: mode === p ? phaseColor : 'transparent',
                     color: mode === p ? '#fff' : 'text.secondary',
                     fontWeight: mode === p ? 700 : 500,
                     '&:hover': { bgcolor: mode === p ? phaseColor : alpha('#000', 0.05) }
                   }}
                 >
                   {phaseLabels[p]}
                 </Button>
               ))}
             </Paper>

             {/* THE CLOCK */}
             <Box position="relative" display="inline-flex" justifyContent="center" alignItems="center" mb={4}>
               <CircularProgress
                 variant="determinate" value={100} size={300} thickness={2}
                 sx={{ color: alpha(phaseColor, 0.1) }}
               />
               <CircularProgress
                 variant="determinate" value={100 - progress} size={300} thickness={2}
                 sx={{ 
                   color: phaseColor, position: 'absolute', left: 0,
                   [`& .MuiCircularProgress-circle`]: { strokeLinecap: 'round' },
                 }}
               />
               
               <Box sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                 <Typography variant="h1" fontWeight={700} sx={{ fontSize: '5rem', fontFamily: 'monospace', letterSpacing: -2, color: 'text.primary' }}>
                    {pad(mm)}:{pad(ss)}
                 </Typography>
                 <Chip 
                    label={`Phiên #${cycle + 1}`} 
                    size="small" 
                    sx={{ mt: 1, bgcolor: alpha(phaseColor, 0.1), color: phaseColor, fontWeight: 700 }} 
                 />
               </Box>
             </Box>

             {/* Controls */}
             <Stack direction="row" spacing={2}>
                {!isRunning ? (
                  <Button variant="contained" size="large" onClick={startTimer} startIcon={<PlayArrowIcon />}
                    sx={{ bgcolor: phaseColor, borderRadius: 10, px: 4, py: 1.5, fontSize: '1.1rem', '&:hover': { bgcolor: alpha(phaseColor, 0.9) } }}>
                    BẮT ĐẦU
                  </Button>
                ) : (
                  <Button variant="contained" size="large" color="warning" onClick={pauseTimer} startIcon={<PauseIcon />}
                    sx={{ borderRadius: 10, px: 4, py: 1.5, fontSize: '1.1rem' }}>
                    TẠM DỪNG
                  </Button>
                )}
                
                <IconButton onClick={resetTimer} sx={{ border: '1px solid', borderColor: 'divider', width: 56, height: 56 }}>
                   <ReplayIcon />
                </IconButton>
                
                <IconButton onClick={skipTimer} sx={{ border: '1px solid', borderColor: 'divider', width: 56, height: 56 }}>
                   <SkipNextIcon />
                </IconButton>
             </Stack>

          </Grid>

          {/* RIGHT: SETTINGS & LOGS */}
          <Grid item xs={12} md={5}>
             {/* Focus Selection */}
             <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 3 }}>
                <Typography variant="h6" fontWeight={700} gutterBottom>Bạn đang làm gì?</Typography>
                <Stack spacing={2}>
                  <TextField select label="Chọn Công việc" value={selectedTask} onChange={e => setSelectedTask(e.target.value)} fullWidth size="small">
                    <MenuItem value=""><em>-- Không chọn --</em></MenuItem>
                    {tasks.map(t => <MenuItem key={t.task_id} value={t.task_id}>{t.task_title}</MenuItem>)}
                  </TextField>
                  <TextField select label="Chọn Môn học" value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)} fullWidth size="small">
                    <MenuItem value=""><em>-- Không chọn --</em></MenuItem>
                    {subjects.map(s => <MenuItem key={s.subject_id} value={s.subject_id}>{s.subject_name}</MenuItem>)}
                  </TextField>
                </Stack>
             </Paper>

             {/* Today's Log */}
             <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid', borderColor: 'divider', maxHeight: 400, display: 'flex', flexDirection: 'column' }}>
                <Box display="flex" alignItems="center" gap={1} mb={2}>
                   <HistoryIcon color="action" />
                   <Typography variant="h6" fontWeight={700}>Hôm nay</Typography>
                   <Chip label={`${today.total} phút`} size="small" color="primary" sx={{ ml: 'auto' }} />
                </Box>
                <Box sx={{ overflowY: 'auto', flex: 1, pr: 1 }}>
                   {today.list.length === 0 ? (
                      <Typography variant="body2" color="text.secondary" align="center" py={2}>Chưa có phiên tập trung nào.</Typography>
                   ) : (
                      <Stack spacing={1.5}>
                         {today.list.map((s, idx) => (
                            <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1, bgcolor: '#f9fafb', borderRadius: 2 }}>
                               <Box display="flex" alignItems="center" gap={1.5}>
                                  <TaskAltIcon color="success" fontSize="small" />
                                  <Box>
                                     <Typography variant="body2" fontWeight={600}>{s.task_title || s.subject_name || 'Focus Session'}</Typography>
                                     <Typography variant="caption" color="text.secondary">
                                        {new Date(s.start_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                     </Typography>
                                  </Box>
                               </Box>
                               <Typography variant="body2" fontWeight={700}>{s.duration_minutes}p</Typography>
                            </Box>
                         ))}
                      </Stack>
                   )}
                </Box>
             </Paper>
          </Grid>
        </Grid>

        {/* SETTINGS DIALOG */}
        <Dialog open={openSettings} onClose={() => setOpenSettings(false)} maxWidth="xs" fullWidth>
           <DialogTitle>Cài đặt Timer</DialogTitle>
           <DialogContent dividers>
              <Stack spacing={3} py={1}>
                 <Box>
                    <Typography variant="subtitle2" gutterBottom color="text.secondary">THỜI GIAN (PHÚT)</Typography>
                    <Stack direction="row" spacing={2}>
                       <TextField label="Work" type="number" size="small" value={cfg.workMin} onChange={e => setCfg(c => ({...c, workMin: Number(e.target.value)}))} fullWidth />
                       <TextField label="Short" type="number" size="small" value={cfg.shortMin} onChange={e => setCfg(c => ({...c, shortMin: Number(e.target.value)}))} fullWidth />
                       <TextField label="Long" type="number" size="small" value={cfg.longMin} onChange={e => setCfg(c => ({...c, longMin: Number(e.target.value)}))} fullWidth />
                    </Stack>
                 </Box>
                 <Divider />
                 <Box>
                    <Typography variant="subtitle2" gutterBottom color="text.secondary">TÙY CHỌN</Typography>
                    <FormControlLabel control={<Switch checked={cfg.autoStartBreak} onChange={e => setCfg(c => ({...c, autoStartBreak: e.target.checked}))} />} label="Tự động bắt đầu nghỉ" />
                    <FormControlLabel control={<Switch checked={cfg.autoStartWork} onChange={e => setCfg(c => ({...c, autoStartWork: e.target.checked}))} />} label="Tự động bắt đầu Work" />
                    <FormControlLabel control={<Switch checked={cfg.sound} onChange={e => setCfg(c => ({...c, sound: e.target.checked}))} />} 
                       label={<Box display="flex" alignItems="center" gap={1}>{cfg.sound ? <VolumeUpIcon fontSize="small" /> : <VolumeOffIcon fontSize="small" />} Âm thanh</Box>} 
                    />
                 </Box>
              </Stack>
           </DialogContent>
           <DialogActions>
              <Button onClick={() => setOpenSettings(false)}>Đóng</Button>
           </DialogActions>
        </Dialog>

      </Container>
    </Box>
  );
}