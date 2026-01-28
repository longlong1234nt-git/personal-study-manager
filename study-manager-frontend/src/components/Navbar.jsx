import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import useAuthStore from '../stores/authStore';

import { styled, alpha } from '@mui/material/styles';
import {
  Drawer, Box, Toolbar, List, ListItemButton, ListItemIcon, ListItemText,
  IconButton, Typography, Divider, useMediaQuery, Tooltip
} from '@mui/material';

// Icons
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import SchoolIcon from '@mui/icons-material/School';
import AssignmentIcon from '@mui/icons-material/Assignment';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import StyleIcon from '@mui/icons-material/Style';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import TimerIcon from '@mui/icons-material/Timer';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import LogoutIcon from '@mui/icons-material/Logout';
import AddTaskIcon from '@mui/icons-material/AddTask';
import PersonIcon from '@mui/icons-material/Person';
import NotificationsBell from './NotificationsBell';
import ParentGateButton from './ParentGateButton';

// Import thêm Icon cho menu phụ huynh & học sinh
import RedeemIcon from '@mui/icons-material/Redeem';
import HistoryEduIcon from '@mui/icons-material/HistoryEdu';
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard';
import UploadFileIcon from '@mui/icons-material/UploadFile'; // [MỚI] Icon Import

const DRAWER_WIDTH = 220;

// NavLink active style for MUI ListItemButton
const NavItem = styled(ListItemButton)(({ theme }) => ({
  borderRadius: 8,
  margin: '2px 6px',
  '&.active': {
    background: alpha(theme.palette.common.white, 0.15),
  },
}));

export default function Navbar() {
  const token = useAuthStore((s) => s.token);
  const logout = useAuthStore((s) => s.logout);
  
  const isParentMode = useAuthStore((s) => s.isParentMode);
  
  const navigate = useNavigate();

  const isDesktop = useMediaQuery('(min-width:900px)');
  const [openMobile, setOpenMobile] = useState(false);

  if (!token) return null;

  const drawerPaperSx = {
    width: DRAWER_WIDTH,
    bgcolor: 'primary.main',
    color: 'primary.contrastText',
    borderRight: 0,
  };

  const activeClass = ({ isActive }) => (isActive ? 'active' : undefined);

  const DrawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Brand + Bell */}
      <Toolbar sx={{ px: 2, gap: 1, alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h6" fontWeight={800}>
          Study Manager
        </Typography>
        <NotificationsBell windowDays={7} pollMs={60000} />
      </Toolbar>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.2)' }} />

      {/* Menu Chính (Vùng cuộn) */}
      <Box sx={{ flex: 1, overflowY: 'auto' }}>
        <List dense>
          {/* --- Nút Tạo mới (Action) --- */}
          <NavItem 
            component={NavLink} 
            to="/tasks/new" 
            className={activeClass}
            sx={{ 
              mb: 1,
              backgroundColor: 'rgba(255, 255, 255, 0.1)', 
              border: '1px dashed rgba(255, 255, 255, 0.3)',
              '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.2)' }
            }}
          >
            <ListItemIcon sx={{ color: 'inherit' }}><AddTaskIcon /></ListItemIcon>
            <ListItemText primary="Tạo công việc" primaryTypographyProps={{ fontWeight: 700 }} />
          </NavItem>

          <Divider sx={{ my: 1, borderColor: 'rgba(255,255,255,0.1)' }} />

          {/* --- Navigation --- */}
          <NavItem component={NavLink} to="/dashboard" end className={activeClass}>
            <ListItemIcon sx={{ color: 'inherit' }}><DashboardIcon /></ListItemIcon>
            <ListItemText primary="Dashboard" />
          </NavItem>

          <NavItem component={NavLink} to="/subjects" className={activeClass}>
            <ListItemIcon sx={{ color: 'inherit' }}><MenuBookIcon /></ListItemIcon>
            <ListItemText primary="Môn học" />
          </NavItem>

          <NavItem component={NavLink} to="/exams" className={activeClass}>
            <ListItemIcon sx={{ color: 'inherit' }}><SchoolIcon /></ListItemIcon>
            <ListItemText primary="Kỳ thi" />
          </NavItem>

          <NavItem component={NavLink} to="/decks" className={activeClass}>
            <ListItemIcon sx={{ color: 'inherit' }}><StyleIcon /></ListItemIcon>
            <ListItemText primary="Bộ thẻ" />
          </NavItem>

          <NavItem component={NavLink} to="/tags" className={activeClass}>
            <ListItemIcon sx={{ color: 'inherit' }}><LocalOfferIcon /></ListItemIcon>
            <ListItemText primary="Nhãn" />
          </NavItem>

          <NavItem
            component={NavLink}
            to="/calendar"
            className={activeClass}
            sx={{
              mt: 0.5,
              backgroundColor: 'success.main',
              '&:hover': { backgroundColor: 'success.dark' },
              '&.active': { backgroundColor: 'success.dark' },
              color: 'common.white',
            }}
          >
            <ListItemIcon sx={{ color: 'inherit' }}><CalendarMonthIcon /></ListItemIcon>
            <ListItemText primary="Calendar" />
          </NavItem>

          <NavItem component={NavLink} to="/focus" className={activeClass}>
            <ListItemIcon sx={{ color: 'inherit' }}><TimerIcon /></ListItemIcon>
            <ListItemText primary="Focus Timer" />
          </NavItem>

          {/* --- [MỚI] MENU IMPORT TÀI LIỆU --- */}
          <NavItem component={NavLink} to="/import" className={activeClass}>
            <ListItemIcon sx={{ color: 'inherit' }}><UploadFileIcon /></ListItemIcon>
            <ListItemText primary="Import Tài liệu" />
          </NavItem>
          {/* ---------------------------------- */}

          {/* --- MENU CỬA HÀNG QUÀ (DÀNH CHO HỌC SINH) --- */}
          <NavItem 
            component={NavLink} 
            to="/rewards" 
            className={activeClass}
            sx={{ 
              mt: 1,
              // Tạo viền nổi bật để học sinh dễ thấy
              border: '1px solid rgba(144, 202, 249, 0.5)', 
              bgcolor: 'rgba(33, 150, 243, 0.1)',
              '&:hover': { bgcolor: 'rgba(33, 150, 243, 0.2)' }
            }}
          >
            <ListItemIcon sx={{ color: 'inherit' }}><CardGiftcardIcon /></ListItemIcon>
            <ListItemText primary="Cửa hàng quà" primaryTypographyProps={{ fontWeight: 700 }} />
          </NavItem>
          {/* --------------------------------------------------- */}

        </List>

        {/* 2. MENU KHU VỰC PHỤ HUYNH (CHỈ HIỆN KHI isParentMode = TRUE) */}
        {isParentMode && (
            <Box sx={{ mt: 2, mb: 1, px: 1 }}>
              <Divider sx={{ borderColor: '#ff9800', mb: 1, borderStyle: 'dashed', borderWidth: 1 }} />
              
              <Typography 
                variant="caption" 
                sx={{ 
                    px: 2, 
                    fontWeight: 'bold', 
                    display: 'block', 
                    mb: 0.5,
                    color: '#ffb74d'
                }}
              >
                KHU VỰC PHỤ HUYNH
              </Typography>

              {/* Menu 1: Duyệt thưởng */}
              <NavItem 
                component={NavLink} 
                to="/rewards-management" 
                className={activeClass}
                sx={{ 
                  bgcolor: 'rgba(255, 152, 0, 0.15)',
                  color: '#ffcc80', 
                  '&:hover': { bgcolor: 'rgba(255, 152, 0, 0.25)' },
                  mb: 0.5
                }}
              >
                <ListItemIcon sx={{ color: 'inherit' }}><RedeemIcon /></ListItemIcon>
                <ListItemText primary="Duyệt thưởng" />
              </NavItem>

              {/* Menu 2: Nhật ký hoạt động */}
              <NavItem 
                component={NavLink} 
                to="/activity-logs" 
                className={activeClass}
                sx={{ 
                  bgcolor: 'rgba(255, 152, 0, 0.15)',
                  color: '#ffcc80',
                  '&:hover': { bgcolor: 'rgba(255, 152, 0, 0.25)' }
                }}
              >
                <ListItemIcon sx={{ color: 'inherit' }}><HistoryEduIcon /></ListItemIcon>
                <ListItemText primary="Nhật ký hoạt động" />
              </NavItem>
            </Box>
        )}

        {/* Nút Chuyển chế độ */}
        <Box sx={{ px: 1.5, pb: 2, mt: 1 }}>
           <ParentGateButton />
        </Box>

      </Box>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.2)' }} />

      {/* --- KHU VỰC USER & LOGOUT --- */}
      <Box sx={{ p: 1.5, display: 'flex', gap: 1 }}>
        <Tooltip title="Hồ sơ của tôi">
          <NavItem
            component={NavLink}
            to="/profile"
            className={activeClass}
            sx={{
              flex: 1, 
              justifyContent: 'center',
              flexDirection: 'column',
              m: 0,
              py: 1,
              bgcolor: 'rgba(255,255,255,0.1)',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' }
            }}
          >
            <ListItemIcon sx={{ color: 'inherit', minWidth: 'auto', mb: 0.5 }}>
                <PersonIcon />
            </ListItemIcon>
            <Typography variant="caption" fontWeight={700}>Hồ sơ</Typography>
          </NavItem>
        </Tooltip>

        <Tooltip title="Đăng xuất">
          <NavItem
            onClick={() => { logout(); navigate('/login', { replace: true }); }}
            sx={{
              flex: 1, 
              justifyContent: 'center',
              flexDirection: 'column',
              m: 0,
              py: 1,
              bgcolor: 'rgba(244, 67, 54, 0.1)', 
              color: '#ffcdd2',
              '&:hover': { bgcolor: 'rgba(244, 67, 54, 0.2)', color: '#fff' }
            }}
          >
            <ListItemIcon sx={{ color: 'inherit', minWidth: 'auto', mb: 0.5 }}>
                <LogoutIcon />
            </ListItemIcon>
            <Typography variant="caption" fontWeight={700}>Đăng xuất</Typography>
          </NavItem>
        </Tooltip>
      </Box>
    </Box>
  );

  return (
    <>
      {!isDesktop && (
        <IconButton
          onClick={() => setOpenMobile(true)}
          sx={{
            position: 'fixed', top: 10, left: 10, zIndex: (t) => t.zIndex.drawer + 1,
            bgcolor: 'primary.main', color: 'primary.contrastText',
            '&:hover': { bgcolor: 'primary.dark' }
          }}
        >
          <MenuIcon />
        </IconButton>
      )}

      {!isDesktop && (
        <Box sx={{ position: 'fixed', top: 10, right: 10, zIndex: (t) => t.zIndex.drawer + 1, bgcolor: 'transparent' }}>
          <NotificationsBell windowDays={7} pollMs={60000} />
        </Box>
      )}

      <Drawer
        variant={isDesktop ? 'permanent' : 'temporary'}
        open={isDesktop || openMobile}
        onClose={() => setOpenMobile(false)}
        ModalProps={{ keepMounted: true }}
        PaperProps={{ sx: drawerPaperSx }}
      >
        {DrawerContent}
      </Drawer>
    </>
  );
}

export const NAVBAR_WIDTH = DRAWER_WIDTH;