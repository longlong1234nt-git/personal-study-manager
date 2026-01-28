// src/pages/FocusPage.jsx
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  getTodaySessions,
  startSession,
  stopSession,
  getCurrent,
} from '../services/focusService';
import { getTasks } from '../services/taskService';
import { getSubjects } from '../services/subjectService';

// MUI Imports
import {
  Container, Grid, Paper, Typography, Button, Box,
  CircularProgress, TextField, MenuItem, Stack, Chip, Alert, Tooltip
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

// Icons
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import StopIcon from '@mui/icons-material/Stop';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import SchoolIcon from '@mui/icons-material/School';
import HistoryIcon from '@mui/icons-material/History';
import AccessTimeIcon from '@mui/icons-material/AccessTime';

// --- Helpers ---
const pad = (n) => String(Math.floor(n)).padStart(2, '0');
const fmtCountdown = (seconds) => {
  const absSec = Math.abs(seconds);
  const m = Math.floor(absSec / 60);
  const s = absSec % 60;
  return `${seconds < 0 ? '+' : ''}${pad(m)}:${pad(s)}`;
};

// FIX: Hàm giúp chuyển đổi mọi response thành Array an toàn
const toArray = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.items)) return response.data.items;
  if (Array.isArray(response?.data?.rows)) return response.data.rows;
  return [];
};

export default function FocusPage() {
  const theme = useTheme();

  // --- Data State ---
  const [sessionsToday, setSessionsToday] = useState([]);
  const [runningSession, setRunningSession] = useState(null); 
  const [tasks, setTasks] = useState([]); // State này bị lỗi trước đó
  const [subjects, setSubjects] = useState([]);

  // --- Timer State ---
  const [currentSessionSeconds, setCurrentSessionSeconds] = useState(0);
  const [offsetSeconds, setOffsetSeconds] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const [targetMinutes, setTargetMinutes] = useState(25); 
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const timerIntervalRef = useRef(null);

  // --- 1. Load Data ---
  useEffect(() => {
    (async () => {
      try {
        // FIX: Sử dụng toArray để đảm bảo setTasks nhận vào mảng
        const [tRes, sRes] = await Promise.allSettled([getTasks(), getSubjects()]);
        
        if (tRes.status === 'fulfilled') {
           setTasks(toArray(tRes.value));
        }
        
        if (sRes.status === 'fulfilled') {
           setSubjects(toArray(sRes.value));
        }

        await loadCurrentState();
      } catch (e) {
        console.error("Lỗi tải dữ liệu:", e);
      } finally {
        setLoading(false);
      }
    })();
    return () => clearInterval(timerIntervalRef.current);
  }, []);

  // --- 2. Timer Logic ---
  async function loadCurrentState() {
    try {
      const [curRes, todayRes] = await Promise.all([
        getCurrent().catch(() => null),
        getTodaySessions().catch(() => ({ data: [] }))
      ]);

      // FIX: Cũng áp dụng toArray cho sessionsToday
      setSessionsToday(toArray(todayRes));

      const cur = curRes?.data;
      if (cur && cur.session_id && !cur.end_time) {
        setRunningSession(cur);
        setIsPaused(false);
        if (cur.task_id) setSelectedTaskId(cur.task_id);
        if (cur.subject_id) setSelectedSubjectId(cur.subject_id);
        
        startClientTimer(cur.start_time);
      } else {
        if (!isPaused) {
          setRunningSession(null);
          setCurrentSessionSeconds(0);
          stopClientTimer();
        }
      }
    } catch (e) {
      console.error("Load state error", e);
    }
  }

  function startClientTimer(startTimeIso) {
    stopClientTimer();
    const startMs = new Date(startTimeIso).getTime();
    
    const update = () => {
      const now = Date.now();
      const diffSec = Math.floor((now - startMs) / 1000);
      setCurrentSessionSeconds(diffSec);
    };
    update();
    timerIntervalRef.current = setInterval(update, 1000);
  }

  function stopClientTimer() {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    timerIntervalRef.current = null;
  }

  // --- 3. Actions ---
  async function handleStart() {
    setMsg('');
    try {
      const res = await startSession({
        task_id: selectedTaskId ? Number(selectedTaskId) : undefined,
        subject_id: selectedSubjectId ? Number(selectedSubjectId) : undefined,
      });
      const newSession = res?.data;
      if (newSession) {
        setRunningSession(newSession);
        setIsPaused(false); 
        startClientTimer(newSession.start_time);
        loadCurrentState(); 
      }
    } catch (e) {
      setMsg(e?.response?.data?.message || "Không thể bắt đầu phiên.");
    }
  }

  async function handlePause() {
    if (!runningSession) return;
    try {
      await stopSession(runningSession.session_id);
      setOffsetSeconds(prev => prev + currentSessionSeconds);
      setCurrentSessionSeconds(0);
      stopClientTimer();
      setIsPaused(true);
      setRunningSession(null); 
      
      const todayRes = await getTodaySessions().catch(() => ({ data: [] }));
      setSessionsToday(toArray(todayRes));

    } catch (e) {
      setMsg("Lỗi khi tạm dừng.");
    }
  }

  async function handleStop() {
    setMsg('');
    try {
      if (runningSession) {
        await stopSession(runningSession.session_id);
      }
      setRunningSession(null);
      setIsPaused(false);
      setOffsetSeconds(0);
      setCurrentSessionSeconds(0);
      stopClientTimer();
      
      const todayRes = await getTodaySessions().catch(() => ({ data: [] }));
      setSessionsToday(toArray(todayRes));
    } catch (e) {
      setMsg("Lỗi khi kết thúc phiên.");
    }
  }

  // --- 4. Calculations UI ---
  const totalElapsed = offsetSeconds + currentSessionSeconds;
  const targetSeconds = targetMinutes * 60;
  const remainingSeconds = targetSeconds - totalElapsed;
  const isOvertime = remainingSeconds < 0;
  
  const progress = isOvertime ? 100 : ((remainingSeconds / targetSeconds) * 100);
  const circleColor = isOvertime ? theme.palette.error.main : (isPaused ? theme.palette.warning.main : theme.palette.primary.main);
  const statusText = isOvertime ? "OVERTIME" : (isPaused ? "TẠM DỪNG" : (runningSession ? "ĐANG TẬP TRUNG" : "SẴN SÀNG"));

  return (
    <Box sx={{ bgcolor: '#F4F6F8', minHeight: '100vh', py: 4 }}>
      <Container maxWidth="md">
        
        <Box textAlign="center" mb={4}>
          <Typography variant="h4" fontWeight={800} color="text.primary">Focus Mode</Typography>
        </Box>

        <Grid container spacing={3}>
          {/* LEFT: TIMER & CONTROLS */}
          <Grid item xs={12} md={7}>
            <Paper 
              elevation={0}
              sx={{ 
                p: 4, 
                borderRadius: 4, 
                display: 'flex', 
                flexDirection: 'column', 
                alignItems: 'center',
                bgcolor: '#fff',
                border: '1px solid',
                borderColor: 'divider'
              }}
            >
               {!runningSession && !isPaused && (
                 <Box mb={4} display="flex" alignItems="center" gap={2}>
                    <Typography variant="body2" fontWeight={600} color="text.secondary">Mục tiêu:</Typography>
                    <Stack direction="row" spacing={1}>
                      {[15, 25, 45, 60].map(m => (
                        <Chip 
                          key={m} 
                          label={`${m}p`} 
                          onClick={() => setTargetMinutes(m)} 
                          color={targetMinutes === m ? "primary" : "default"}
                          variant={targetMinutes === m ? "filled" : "outlined"}
                          clickable
                        />
                      ))}
                    </Stack>
                 </Box>
               )}

               <Box position="relative" display="inline-flex" justifyContent="center" alignItems="center" mb={4}>
                 <CircularProgress
                   variant="determinate"
                   value={100}
                   size={280}
                   thickness={2}
                   sx={{ color: alpha(theme.palette.grey[300], 0.5) }}
                 />
                 <CircularProgress
                   variant="determinate"
                   value={progress} 
                   size={280}
                   thickness={2}
                   sx={{ 
                     color: circleColor,
                     position: 'absolute',
                     left: 0,
                     transition: 'all 1s linear',
                   }}
                 />
                 
                 <Box sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                   <Typography 
                      variant="h1" 
                      fontWeight={700} 
                      sx={{ 
                        fontSize: '4.5rem', 
                        fontFamily: 'monospace', 
                        color: isOvertime ? 'error.main' : 'text.primary' 
                      }}
                   >
                      {fmtCountdown(isOvertime ? totalElapsed - targetSeconds : remainingSeconds)}
                   </Typography>
                   <Typography variant="subtitle1" color={isOvertime ? "error" : "text.secondary"} fontWeight={600} sx={{ mt: -1 }}>
                      {statusText}
                   </Typography>
                 </Box>
               </Box>

               {msg && <Alert severity="error" sx={{ mb: 2, width: '100%' }}>{msg}</Alert>}

               {!runningSession && !isPaused && (
                 <Button
                   variant="contained"
                   size="large"
                   onClick={handleStart}
                   startIcon={<PlayArrowIcon />}
                   sx={{ borderRadius: 50, px: 6, py: 1.5, fontSize: '1.2rem', textTransform: 'none', boxShadow: theme.shadows[4] }}
                 >
                   Bắt đầu phiên
                 </Button>
               )}

               {runningSession && (
                 <Stack direction="row" spacing={2}>
                   <Tooltip title="Tạm dừng (Ghi lại thời gian hiện tại)">
                     <Button
                       variant="contained"
                       color="warning"
                       size="large"
                       onClick={handlePause}
                       startIcon={<PauseIcon />}
                       sx={{ borderRadius: 50, px: 4, py: 1.5, fontSize: '1.1rem' }}
                     >
                       Tạm dừng
                     </Button>
                   </Tooltip>
                   <Button
                     variant="outlined"
                     color="error"
                     size="large"
                     onClick={handleStop}
                     startIcon={<StopIcon />}
                     sx={{ borderRadius: 50, px: 4, py: 1.5, fontSize: '1.1rem' }}
                   >
                     Kết thúc
                   </Button>
                 </Stack>
               )}

               {isPaused && (
                 <Stack direction="row" spacing={2}>
                   <Button
                     variant="contained"
                     color="success"
                     size="large"
                     onClick={handleStart} 
                     startIcon={<PlayArrowIcon />}
                     sx={{ borderRadius: 50, px: 4, py: 1.5, fontSize: '1.1rem' }}
                   >
                     Tiếp tục
                   </Button>
                   <Button
                     variant="outlined"
                     color="error"
                     size="large"
                     onClick={handleStop}
                     startIcon={<StopIcon />}
                     sx={{ borderRadius: 50, px: 4, py: 1.5, fontSize: '1.1rem' }}
                   >
                     Kết thúc
                   </Button>
                 </Stack>
               )}

            </Paper>
          </Grid>

          {/* RIGHT: SETTINGS & HISTORY */}
          <Grid item xs={12} md={5}>
             <Paper elevation={0} sx={{ p: 3, borderRadius: 3, mb: 3, border: '1px solid', borderColor: 'divider' }}>
                <Typography variant="h6" fontWeight={700} gutterBottom>Thông tin phiên</Typography>
                <Stack spacing={2.5}>
                   <TextField
                      select
                      label="Công việc (Task)"
                      value={selectedTaskId}
                      onChange={(e) => setSelectedTaskId(e.target.value)}
                      disabled={!!runningSession} 
                      fullWidth size="small"
                      InputProps={{ startAdornment: <TaskAltIcon color="action" sx={{ mr: 1 }} /> }}
                   >
                      <MenuItem value=""><em>-- Không chọn --</em></MenuItem>
                      {/* FIX: Sử dụng Array.isArray để render an toàn */}
                      {Array.isArray(tasks) && tasks.map(t => (
                        <MenuItem key={t.task_id} value={t.task_id}>{t.task_title}</MenuItem>
                      ))}
                   </TextField>

                   <TextField
                      select
                      label="Môn học (Subject)"
                      value={selectedSubjectId}
                      onChange={(e) => setSelectedSubjectId(e.target.value)}
                      disabled={!!runningSession}
                      fullWidth size="small"
                      InputProps={{ startAdornment: <SchoolIcon color="action" sx={{ mr: 1 }} /> }}
                   >
                      <MenuItem value=""><em>-- Không chọn --</em></MenuItem>
                      {Array.isArray(subjects) && subjects.map(s => (
                        <MenuItem key={s.subject_id} value={s.subject_id}>{s.subject_name}</MenuItem>
                      ))}
                   </TextField>
                </Stack>
             </Paper>

             <Paper elevation={0} sx={{ p: 0, borderRadius: 3, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
                <Box p={2} bgcolor={alpha(theme.palette.primary.main, 0.05)} borderBottom="1px solid" borderColor="divider">
                   <Box display="flex" alignItems="center" gap={1}>
                      <HistoryIcon color="primary" />
                      <Typography variant="subtitle1" fontWeight={700} color="primary.main">Lịch sử hôm nay</Typography>
                   </Box>
                </Box>
                
                <Box maxHeight={300} sx={{ overflowY: 'auto' }}>
                   {(!sessionsToday || sessionsToday.length === 0) ? (
                      <Box p={3} textAlign="center">
                         <Typography variant="body2" color="text.secondary">Chưa có phiên nào hôm nay.</Typography>
                      </Box>
                   ) : (
                      <Stack divider={<Box sx={{ borderBottom: '1px dashed #eee' }} />}>
                         {sessionsToday.map((s, idx) => (
                            <Box key={idx} p={2} display="flex" justifyContent="space-between" alignItems="center">
                               <Box>
                                  <Typography variant="body2" fontWeight={600}>
                                     {s.task_title || s.subject_name || 'Focus Session'}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary" display="flex" alignItems="center" gap={0.5}>
                                     <AccessTimeIcon sx={{ fontSize: 12 }} />
                                     {new Date(s.start_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                     {s.end_time && ` - ${new Date(s.end_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`}
                                  </Typography>
                               </Box>
                               <Chip 
                                  label={s.end_time ? `${s.duration_minutes}p` : 'Running'} 
                                  size="small" 
                                  color={s.end_time ? "default" : "success"} 
                                  variant={s.end_time ? "outlined" : "filled"}
                               />
                            </Box>
                         ))}
                      </Stack>
                   )}
                </Box>
             </Paper>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}