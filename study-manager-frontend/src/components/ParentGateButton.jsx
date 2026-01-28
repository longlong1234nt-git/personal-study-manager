// src/components/ParentGateButton.jsx
import React, { useState } from 'react';
import { 
  Button, Dialog, DialogTitle, DialogContent, 
  DialogActions, TextField, Typography, Alert 
} from '@mui/material';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import EscalatorWarningIcon from '@mui/icons-material/EscalatorWarning'; 
import { verifyParentPin } from '../services/userService'; 
import useAuthStore from '../stores/authStore';

export default function ParentGateButton() {
  const { isParentMode, enableParentMode, disableParentMode } = useAuthStore();
  
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleVerify = async () => {
    try {
      await verifyParentPin(pin);
      enableParentMode();
      setOpen(false);
      setPin('');
      setError('');
      alert("Đã chuyển sang chế độ Phụ huynh!");
    } catch (err) {
      setError(err.response?.data?.message || "Mã PIN không đúng!");
    }
  };

  // Hàm xử lý khi Submit form
  const handleSubmit = (e) => {
    e.preventDefault(); // Ngăn trình duyệt reload trang
    handleVerify();
  };

  const handleClose = () => {
    setOpen(false);
    setPin('');
    setError('');
  };

  if (isParentMode) {
    return (
      <Button 
        variant="contained" 
        color="error"
        startIcon={<EscalatorWarningIcon />}
        onClick={disableParentMode}
        fullWidth
        sx={{ mt: 2, textTransform: 'none', fontWeight: 'bold' }}
      >
        Thoát chế độ Phụ huynh
      </Button>
    );
  }

  return (
    <>
      <Button 
        variant="outlined" 
        color="inherit" 
        startIcon={<AdminPanelSettingsIcon />}
        onClick={() => setOpen(true)}
        fullWidth
        sx={{ 
            mt: 2, 
            textTransform: 'none', 
            borderColor: 'rgba(255,255,255,0.5)',
            color: 'white', 
            '&:hover': { borderColor: 'white', bgcolor: 'rgba(255,255,255,0.1)' }
        }}
      >
        Chế độ Phụ huynh
      </Button>

      <Dialog open={open} onClose={handleClose}>
        <form onSubmit={handleSubmit}> 
          
          <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <AdminPanelSettingsIcon color="primary" />
            Nhập mã PIN bảo vệ
          </DialogTitle>
          
          <DialogContent sx={{ minWidth: 300 }}>
            <Typography variant="body2" mb={2} color="text.secondary">
              Nhập mã PIN 4-6 số để mở khóa các chức năng quản lý.
            </Typography>
            
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            <TextField
              autoFocus
              fullWidth
              type="password"
              label="Mã PIN"
              variant="outlined"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              inputProps={{ maxLength: 6, style: { textAlign: 'center', letterSpacing: 5, fontSize: 20 } }}
            />
          </DialogContent>
          
          <DialogActions>
            <Button onClick={handleClose}>Hủy</Button>
            <Button type="submit" variant="contained">Xác nhận</Button>
          </DialogActions>

        </form>
      </Dialog>
    </>
  );
}