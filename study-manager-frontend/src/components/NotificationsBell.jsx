// src/components/NotificationsBell.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getNotifications } from '../services/notificationService';
import useAuthStore from '../stores/authStore';

import IconButton from '@mui/material/IconButton';
import Badge from '@mui/material/Badge';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import ListItemText from '@mui/material/ListItemText';
import ListItemIcon from '@mui/material/ListItemIcon';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Box from '@mui/material/Box';

import NotificationsIcon from '@mui/icons-material/Notifications';
import AssignmentIcon from '@mui/icons-material/Assignment';
import SchoolIcon from '@mui/icons-material/School';
import EventIcon from '@mui/icons-material/Event';

const LS_KEY = 'notif_seen_v1';

// Hàm helper format ngày an toàn
const getSafeDateString = (isoString) => {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return 'Lỗi ngày'; 
  return d.toLocaleDateString('vi-VN'); 
};

// Hàm helper format ngày giờ an toàn
const getSafeDateTimeString = (isoString) => {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleString('vi-VN', { 
    hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' 
  });
};

export default function NotificationsBell({ windowDays = 7, pollMs = 60000 }) {
  const token = useAuthStore((s) => s.token);
  const navigate = useNavigate();

  const [anchorEl, setAnchorEl] = useState(null);
  const open = !!anchorEl;

  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState([]);

  const [seen, setSeen] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem(LS_KEY) || '[]')); }
    catch { return new Set(); }
  });

  const unseenCount = useMemo(
    () => items.filter(it => !seen.has(it.key)).length,
    [items, seen]
  );

  const timerRef = useRef(null);

  async function load() {
    if (!token) return;
    try {
      setLoading(true);
      const data = await getNotifications(windowDays);
      setItems(Array.isArray(data?.items) ? data.items : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!token) return;
    load();
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(load, pollMs);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [token, windowDays, pollMs]);

  function handleOpen(e) {
    setAnchorEl(e.currentTarget);
    const allKeys = items.map(it => it.key);
    const merged = new Set([...seen, ...allKeys]);
    setSeen(merged);
    try { localStorage.setItem(LS_KEY, JSON.stringify([...merged])); } catch {}
  }
  function handleClose() { setAnchorEl(null); }

  const TaskIcon = <AssignmentIcon fontSize="small" />;
  const ExamIcon = <SchoolIcon fontSize="small" />;
  const menuId = open ? 'notif-menu' : undefined;

  return (
    <>
      <Tooltip title="Thông báo">
        <span>
          <IconButton
            color="inherit"
            onClick={handleOpen}
            aria-controls={menuId}
            aria-haspopup="true"
            aria-expanded={open ? 'true' : undefined}
          >
            <Badge badgeContent={unseenCount} color="error">
              <NotificationsIcon />
            </Badge>
          </IconButton>
        </span>
      </Tooltip>

      <Menu
        id={menuId}
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        PaperProps={{ sx: { width: 360, maxHeight: 520 } }}
      >
        {/* Header */}
        <MenuItem disableRipple disabled sx={{ opacity: 1 }}>
          <ListItemIcon><NotificationsIcon /></ListItemIcon>
          <ListItemText
            primary="Thông báo sắp tới"
            secondary={`Trong ${windowDays} ngày`}
            primaryTypographyProps={{ component: 'span' }}
            secondaryTypographyProps={{ component: 'span' }}
          />
          {loading && <CircularProgress size={16} sx={{ ml: 1 }} />}
        </MenuItem>
        <Divider />

        {/* Danh sách */}
        {items.length === 0 ? (
          <MenuItem disabled>
            <ListItemText
              primary="Chưa có thông báo."
              primaryTypographyProps={{ component: 'span' }}
            />
          </MenuItem>
        ) : (
          <MenuList disablePadding dense>
            {items.map((it) => {
              const isSeen = seen.has(it.key);
              const isTask = it.item_type === 'task';
              
              // Sử dụng hàm helper an toàn để lấy chuỗi ngày
              const dateStr = getSafeDateString(it.at);
              const dateTimeStr = getSafeDateTimeString(it.at);

              return (
                <MenuItem
                  key={it.key}
                  onClick={() => { handleClose(); if (it.href) navigate(it.href); }}
                  sx={{ alignItems: 'flex-start', gap: 1 }}
                >
                  <ListItemIcon sx={{ mt: 0.5 }}>
                    {isTask ? TaskIcon : ExamIcon}
                  </ListItemIcon>

                  <ListItemText
                    primary={
                      <Typography component="span" fontWeight={isSeen ? 400 : 700} display="block">
                        {it.title}
                      </Typography>
                    }
                    secondary={
                      isTask ? (
                        // --- HIỂN THỊ CHO TASK ---
                        <Box display="flex" alignItems="center" gap={0.5} mt={0.5}>
                          <EventIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
                          <Typography variant="caption" color="text.secondary">
                             Hạn chót: {dateStr}
                          </Typography>
                          
                          {/* Hiển thị thêm nhãn thời gian (VD: Còn 2 ngày) */}
                          <Typography 
                            variant="caption" 
                            sx={{ 
                              ml: 1, 
                              color: it.priority === 'urgent' ? 'error.main' : 'warning.main',
                              fontWeight: 600
                            }}
                          >
                            ({it.when_label})
                          </Typography>
                        </Box>
                      ) : (
                        // --- HIỂN THỊ CHO EXAM ---
                        <span>
                          <Typography
                            component="span"
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: 'block' }}
                          >
                            {dateTimeStr}
                            {it.room ? ` • ${it.room}` : ''}
                          </Typography>

                          {it.subtitle && (
                            <Typography
                              component="span"
                              variant="caption"
                              color="text.secondary"
                              sx={{ display: 'block' }}
                            >
                              {it.subtitle}
                            </Typography>
                          )}

                          <Typography
                            component="span"
                            variant="caption"
                            sx={{
                              display: 'block',
                              color: it.priority === 'urgent' ? 'error.main'
                                   : it.priority === 'soon' ? 'warning.main'
                                   : 'text.secondary'
                            }}
                          >
                            {it.when_label}
                          </Typography>
                        </span>
                      )
                    }
                    primaryTypographyProps={{ component: 'span' }}
                    secondaryTypographyProps={{ component: 'div' }}
                  />
                </MenuItem>
              );
            })}
          </MenuList>
        )}

        {items.length > 0 && ([
          <Divider key="notif-divider-bottom" />,
          <MenuItem
            key="notif-open-calendar"
            onClick={() => { handleClose(); navigate('/calendar'); }}
          >
            <ListItemText
              primary="Mở Calendar"
              primaryTypographyProps={{ component: 'span' }}
            />
          </MenuItem>
        ])}
      </Menu>
    </>
  );
} 