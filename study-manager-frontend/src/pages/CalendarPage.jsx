// src/pages/CalendarPage.jsx
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

// FullCalendar
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';

// --- 1. IMPORT SOCKET ---
import { socket } from '../services/socketService';
// ------------------------

// Import Export Modal
import ExportCalendarModal from '../components/ExportCalendarModal';

// MUI Imports
import {
  Container, Paper, Typography, Button, Box, IconButton,
  ButtonGroup, ToggleButton, ToggleButtonGroup, Skeleton, Stack, useTheme
} from '@mui/material';
import { styled, alpha } from '@mui/material/styles';

// Icons
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import TodayIcon from '@mui/icons-material/Today';
import ViewWeekIcon from '@mui/icons-material/ViewWeek';
import ViewDayIcon from '@mui/icons-material/ViewDay';
import SchoolIcon from '@mui/icons-material/School';
import AssignmentIcon from '@mui/icons-material/Assignment';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';

// --- SERVICES ---
import {
  getCalendarByRange,
  getCalendarWeek,
  getCalendarDay,
} from '../services/calendarService';
import { getTasksList } from '../services/taskService';
import { getTagsForTask } from '../services/tagService';

// --- Helpers ---
const todayISO = () => new Date().toISOString().slice(0, 10);
const addDays = (d, n) => {
  const dd = new Date(d);
  dd.setDate(dd.getDate() + n);
  return dd.toISOString().slice(0, 10);
};
const monthRange = (dateISO) => {
  const d = new Date(dateISO || todayISO());
  const y = d.getFullYear(), m = d.getMonth();
  const start = new Date(y, m, 1);
  const end = new Date(y, m + 1, 0);
  return [start.toISOString().slice(0, 10), end.toISOString().slice(0, 10)];
};
const toArray = (x) =>
  Array.isArray(x) ? x : (Array.isArray(x?.data) ? x.data : (x?.data?.items ?? []));

// --- Styled Component ---
const CalendarWrapper = styled('div')(({ theme }) => ({
  '& .fc': {
    fontFamily: theme.typography.fontFamily,
    '--fc-border-color': theme.palette.divider,
    '--fc-today-bg-color': alpha(theme.palette.primary.main, 0.08),
    '--fc-now-indicator-color': theme.palette.error.main,
  },
  '& .fc-col-header-cell': {
    backgroundColor: theme.palette.grey[50],
    padding: '8px 0',
    textTransform: 'uppercase',
    fontSize: '0.75rem',
    fontWeight: 700,
    color: theme.palette.text.secondary,
  },
  '& .fc-timegrid-slot': { height: '3rem' },
  '& .fc-event': {
    border: 'none',
    borderRadius: 4,
    boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
    cursor: 'pointer',
    transition: 'transform 0.1s',
    '&:hover': { transform: 'scale(1.01)', zIndex: 10 }
  }
}));

function toFCEvent(ev) {
  let color = '#3b82f6';
  let bgColor = '#eff6ff';

  if (ev.type === 'exam') {
    color = '#f59e0b'; 
    bgColor = '#fff7ed';
  } else if (ev.type === 'task') {
    if (ev.is_completed) {
      color = '#64748b';
      bgColor = '#f1f5f9';
    } else {
       const today = new Date().toISOString().slice(0, 10);
       const isOverdue = ev.due_date && ev.due_date.slice(0, 10) < today;
       color = isOverdue ? '#ef4444' : '#3b82f6';
       bgColor = isOverdue ? '#fef2f2' : '#eff6ff';
    }
  }

  return {
    id: `${ev.type}:${ev.id || ev.task_id}`,
    title: ev.title || ev.task_title || '',
    start: ev.start || ev.due_date,
    end: ev.end || undefined,
    allDay: ev.allDay !== undefined ? ev.allDay : true,
    backgroundColor: bgColor,
    borderColor: color,
    textColor: '#1e293b',
    extendedProps: { ...ev, baseColor: color },
  };
}

export default function CalendarPage() {
  const navigate = useNavigate();
  const theme = useTheme();
  const calendarRef = useRef(null);

  const [view, setView] = useState('week');
  const [date, setDate] = useState(todayISO());
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [showExport, setShowExport] = useState(false);

  const fcView = (v) => v === 'day' ? 'timeGridDay' : v === 'week' ? 'timeGridWeek' : 'dayGridMonth';

  async function load() {
    try {
      // Chỉ hiện loading lần đầu để tránh nháy khi socket update
      if (events.length === 0) setLoading(true);
      setMsg('');
      
      let calendarRows = [];
      if (view === 'day') {
        calendarRows = await getCalendarDay(date);
      } else if (view === 'week') {
        calendarRows = await getCalendarWeek(date);
      } else {
        const [from, to] = monthRange(date);
        calendarRows = await getCalendarByRange(from, to);
      }
      const formattedCalendarEvents = Array.isArray(calendarRows) ? calendarRows.map(toFCEvent) : [];

      const taskList = await getTasksList();
      const rawTasks = toArray(taskList);
      const tasksWithDate = rawTasks.filter(t => t.due_date);

      const tasksWithTags = await Promise.all(tasksWithDate.map(async (task) => {
        try {
          const tagsRes = await getTagsForTask(task.task_id);
          const tags = toArray(tagsRes);
          return { ...task, type: 'task', id: task.task_id, tags: tags };
        } catch (err) {
          return { ...task, type: 'task', id: task.task_id, tags: [] };
        }
      }));

      const formattedTaskEvents = tasksWithTags.map(toFCEvent);
      setEvents([...formattedCalendarEvents, ...formattedTaskEvents]);

    } catch (e) {
      console.error('[calendar][load] error:', e);
      setMsg('Không tải được dữ liệu lịch.');
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }

  // --- LẮNG NGHE SOCKET ---
  useEffect(() => { 
    load(); 
    
    const handleUpdate = (payload) => {
      if (['TASK', 'EXAM', 'SCHEDULE'].includes(payload.type)) {
         console.log("🔔 Calendar update received:", payload);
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
  }, [view, date]); 

  // --- Sync UI FullCalendar (ĐÃ SỬA LỖI FLUSHSYNC) ---
  useEffect(() => {
    const api = calendarRef.current?.getApi?.();
    if (api) {
      // Bọc trong setTimeout để tránh lỗi vòng đời React
      setTimeout(() => {
        const targetView = fcView(view);
        if (api.view?.type !== targetView) api.changeView(targetView);
        api.gotoDate(date);
      }, 0);
    }
  }, [view, date]);
  // -------------------------------------------------

  function goPrev() {
    if (view === 'day') setDate(addDays(date, -1));
    else if (view === 'week') setDate(addDays(date, -7));
    else {
      const d = new Date(date);
      d.setMonth(d.getMonth() - 1);
      setDate(d.toISOString().slice(0, 10));
    }
  }
  function goNext() {
    if (view === 'day') setDate(addDays(date, +1));
    else if (view === 'week') setDate(addDays(date, +7));
    else {
      const d = new Date(date);
      d.setMonth(d.getMonth() + 1);
      setDate(d.toISOString().slice(0, 10));
    }
  }
  function goToday() { setDate(todayISO()); }

  function onEventClick(info) {
    const ev = info.event.extendedProps;
    const rawId = ev.task_id || ev.id; 
    if (ev.type === 'task') {
        navigate(`/tasks/${rawId}`);
    } else if (ev.type === 'exam') {
        navigate(`/exams/${rawId}/edit`);
    }
  }

  function renderEventContent(arg) {
    const ev = arg.event.extendedProps || {};
    const baseColor = ev.baseColor || theme.palette.primary.main;
    const tags = ev.tags || [];
    const isMonthView = view === 'month';
    const isCompleted = ev.is_completed;

    return (
      <Box sx={{
        p: 0.5, borderLeft: `3px solid ${baseColor}`, height: '100%', overflow: 'hidden',
        display: 'flex', flexDirection: 'column', justifyContent: 'center', opacity: isCompleted ? 0.7 : 1,
      }}>
        <Box display="flex" alignItems="center" gap={0.5}>
          {ev.type === 'exam' ? <SchoolIcon sx={{ fontSize: 12, color: baseColor }} /> : 
           isCompleted ? <CheckCircleIcon sx={{ fontSize: 12, color: baseColor }} /> : 
           <AssignmentIcon sx={{ fontSize: 12, color: baseColor }} />}
          
          <Typography variant="caption" fontWeight={700} noWrap sx={{ color: 'text.primary', textDecoration: isCompleted ? 'line-through' : 'none' }}>
            {arg.event.title}
          </Typography>
        </Box>

        {!isMonthView && (
          <>
            {ev.type === 'exam' && (
              <Typography variant="caption" display="block" color="text.secondary" noWrap sx={{ fontSize: '0.7rem' }}>
                 {ev.room ? `• P.${ev.room}` : ''}
              </Typography>
            )}
            {tags.length > 0 && (
              <Stack direction="row" spacing={0.5} mt={0.5} sx={{ overflow: 'hidden' }}>
                {tags.slice(0, 2).map((t) => (
                  <Box key={t.tag_id} component="span" sx={{ fontSize: '0.6rem', px: 0.5, borderRadius: 1, bgcolor: alpha(t.color_code || '#999', 0.2), color: t.color_code || '#666', whiteSpace: 'nowrap' }}>
                    #{t.tag_name}
                  </Box>
                ))}
                {tags.length > 2 && <Typography variant="caption" sx={{fontSize: '0.6rem'}}>...</Typography>}
              </Stack>
            )}
          </>
        )}
      </Box>
    );
  }

  const dateLabel = useMemo(() => {
    const d = new Date(date);
    return d.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' });
  }, [date]);

  const fcPlugins = useMemo(() => [dayGridPlugin, timeGridPlugin, interactionPlugin], []);

  return (
    <Box sx={{ bgcolor: '#F4F6F8', minHeight: '100vh', py: 4 }}>
      <Container maxWidth="xl">
        <Box display="flex" flexDirection={{ xs: 'column', md: 'row' }} alignItems="center" justifyContent="space-between" mb={3} gap={2}>
          <Box display="flex" alignItems="center" gap={2}>
            <Typography variant="h4" fontWeight={800} color="text.primary" sx={{ textTransform: 'capitalize' }}>
              {dateLabel}
            </Typography>
            <ButtonGroup variant="outlined" size="small" sx={{ bgcolor: '#fff' }}>
              <IconButton onClick={goPrev}><ChevronLeftIcon /></IconButton>
              <Button onClick={goToday} startIcon={<TodayIcon />}>Hôm nay</Button>
              <IconButton onClick={goNext}><ChevronRightIcon /></IconButton>
            </ButtonGroup>
          </Box>
          <Box display="flex" gap={2}>
            <Button 
               variant="outlined" 
               startIcon={<PictureAsPdfIcon />}
               onClick={() => setShowExport(true)}
               sx={{ bgcolor: '#fff', color: 'text.secondary', borderColor: 'rgba(0, 0, 0, 0.12)' }}
            >
               Export
            </Button>
            <ToggleButtonGroup
              value={view}
              exclusive
              onChange={(e, newView) => { if (newView) setView(newView); }}
              size="small"
              color="primary"
              sx={{ bgcolor: '#fff' }}
            >
              <ToggleButton value="day"><ViewDayIcon sx={{ mr: 1 }} /> Ngày</ToggleButton>
              <ToggleButton value="week"><ViewWeekIcon sx={{ mr: 1 }} /> Tuần</ToggleButton>
              <ToggleButton value="month"><ViewWeekIcon sx={{ mr: 1 }} /> Tháng</ToggleButton>
            </ToggleButtonGroup>
          </Box>
        </Box>

        {msg && <Typography color="error" align="center" mb={2}>{msg}</Typography>}

        <Paper elevation={0} sx={{
          p: 2, borderRadius: 3, border: '1px solid', borderColor: 'divider', boxShadow: theme.shadows[2],
          background: 'url(/images/greybackground.jpg)',
          backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat', backgroundAttachment: 'fixed'
        }}>
          {loading ? (
            <Skeleton variant="rectangular" width="100%" height={600} sx={{ borderRadius: 2 }} />
          ) : (
            <CalendarWrapper>
              <FullCalendar
                ref={calendarRef}
                plugins={fcPlugins}
                initialView={fcView(view)}
                initialDate={date}
                events={events}
                eventContent={renderEventContent}
                eventClick={onEventClick}
                firstDay={1}
                slotMinTime="06:00:00"
                slotMaxTime="22:00:00"
                allDaySlot={true}
                nowIndicator={true}
                headerToolbar={false}
                height="auto"
                stickyHeaderDates={true}
                dayMaxEvents={true}
              />
            </CalendarWrapper>
          )}
        </Paper>

        <ExportCalendarModal 
          open={showExport} 
          onClose={() => setShowExport(false)} 
        />
      </Container>
    </Box>
  );
}