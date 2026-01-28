import React, { useEffect, useState } from 'react';
import { 
  Box, Typography, Grid, Card, CardContent, CardActions, Button, 
  TextField, Container, Paper, Divider, Chip, Alert, CircularProgress,
  IconButton, Tooltip // [MỚI] Thêm IconButton, Tooltip
} from '@mui/material';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import StorefrontIcon from '@mui/icons-material/Storefront';
import DeleteIcon from '@mui/icons-material/Delete'; // [MỚI] Icon xóa

// [MỚI] Import thêm deleteReward
import { getRewards, createReward, approveReward, deleteReward } from '../services/rewardService';

export default function RewardManagementPage() {
  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const [newTitle, setNewTitle] = useState('');
  const [newCost, setNewCost] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await getRewards();
      setRewards(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleApproval = async (rewardId, action) => {
    try {
      await approveReward(rewardId, action);
      setMsg({ 
        type: 'success', 
        text: action === 'approve' ? 'Đã duyệt yêu cầu thành công!' : 'Đã từ chối và hoàn điểm cho con.' 
      });
      fetchData(); 
    } catch (error) {
      setMsg({ type: 'error', text: 'Có lỗi xảy ra' });
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newTitle || !newCost) return;

    try {
      await createReward({ title: newTitle, cost: parseInt(newCost) });
      setMsg({ type: 'success', text: 'Đã thêm phần thưởng mới vào cửa hàng!' });
      setNewTitle('');
      setNewCost('');
      fetchData();
    } catch (error) {
      setMsg({ type: 'error', text: 'Lỗi khi tạo phần thưởng' });
    }
  };

  // --- [MỚI] HÀM XỬ LÝ XÓA ---
  const handleDelete = async (rewardId, title) => {
    // 1. Hỏi xác nhận trước khi xóa
    if (!window.confirm(`Bạn có chắc muốn xóa phần thưởng "${title}" khỏi cửa hàng không?`)) {
      return;
    }

    try {
      // 2. Gọi API xóa
      await deleteReward(rewardId);
      setMsg({ type: 'success', text: 'Đã xóa phần thưởng thành công!' });
      // 3. Tải lại danh sách
      fetchData();
    } catch (error) {
      setMsg({ type: 'error', text: 'Lỗi khi xóa phần thưởng' });
    }
  };
  // ---------------------------

  const pendingRewards = rewards.filter(r => r.status === 'pending');
  // Lấy các reward 'available' (đang bán) hoặc 'approved' (đã dùng - tuỳ bạn muốn hiện hay không)
  // Ở đây ta chỉ hiện 'available' để xóa cho gọn cửa hàng
  const activeRewards = rewards.filter(r => r.status === 'available');

  if (loading) return <Box p={4} display="flex" justify="center"><CircularProgress /></Box>;

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom fontWeight="bold" sx={{ color: '#ed6c02', display: 'flex', alignItems: 'center', gap: 1 }}>
        <StorefrontIcon fontSize="large" /> Quản Lý Đổi Thưởng (Phụ Huynh)
      </Typography>
      
      {msg.text && <Alert severity={msg.type} sx={{ mb: 3 }} onClose={() => setMsg({})}>{msg.text}</Alert>}

      {/* --- PHẦN 1: YÊU CẦU CẦN DUYỆT --- */}
      <Box mb={5}>
        <Typography variant="h6" gutterBottom sx={{ color: 'error.main', fontWeight: 'bold' }}>
          🔔 Yêu cầu đang chờ duyệt ({pendingRewards.length})
        </Typography>
        
        {pendingRewards.length === 0 ? (
          <Paper sx={{ p: 3, bgcolor: '#f5f5f5', textAlign: 'center' }}>
            <Typography color="text.secondary">Hiện không có yêu cầu đổi quà nào từ con.</Typography>
          </Paper>
        ) : (
          <Grid container spacing={2}>
            {pendingRewards.map((item) => (
              <Grid item xs={12} md={6} key={item.reward_id}>
                <Card sx={{ border: '2px solid #ed6c02', bgcolor: '#fff3e0' }}>
                  <CardContent>
                    <Box display="flex" justifyContent="space-between" alignItems="center">
                      <Typography variant="h6" fontWeight="bold">{item.title}</Typography>
                      <Chip icon={<HourglassTopIcon />} label="Chờ duyệt" color="warning" />
                    </Box>
                    <Typography variant="body1" mt={1}>
                      Giá: <strong>{item.cost} điểm</strong>
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Yêu cầu lúc: {new Date(item.updatedAt).toLocaleString()}
                    </Typography>
                  </CardContent>
                  <CardActions sx={{ justifyContent: 'flex-end', p: 2, pt: 0 }}>
                    <Button 
                      variant="outlined" color="error" startIcon={<CancelIcon />}
                      onClick={() => handleApproval(item.reward_id, 'reject')}
                    >
                      Từ chối
                    </Button>
                    <Button 
                      variant="contained" color="success" startIcon={<CheckCircleIcon />}
                      onClick={() => handleApproval(item.reward_id, 'approve')}
                    >
                      Đồng ý
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>

      <Divider sx={{ my: 4 }} />

      {/* --- PHẦN 2: QUẢN LÝ CỬA HÀNG --- */}
      <Grid container spacing={4}>
        
        {/* Form Tạo Quà Mới */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" gutterBottom fontWeight="bold">Thêm Quà Mới</Typography>
            <form onSubmit={handleCreate}>
              <TextField 
                fullWidth label="Tên phần thưởng (vd: Xem TV 1h)" 
                variant="outlined" margin="normal"
                value={newTitle} onChange={(e) => setNewTitle(e.target.value)}
                required
              />
              <TextField 
                fullWidth label="Số điểm cần đổi (vd: 500)" 
                type="number" variant="outlined" margin="normal"
                value={newCost} onChange={(e) => setNewCost(e.target.value)}
                required
              />
              <Button 
                type="submit" variant="contained" fullWidth 
                startIcon={<AddCircleIcon />} 
                sx={{ mt: 2, bgcolor: '#ed6c02', '&:hover': { bgcolor: '#e65100' } }}
              >
                Đăng lên Cửa hàng
              </Button>
            </form>
          </Paper>
        </Grid>

        {/* Danh sách quà đang có */}
        <Grid item xs={12} md={8}>
          <Typography variant="h6" gutterBottom fontWeight="bold">Đang có trong cửa hàng</Typography>
          <Grid container spacing={2}>
            {activeRewards.map((item) => (
              <Grid item xs={12} sm={6} key={item.reward_id}>
                <Card variant="outlined" sx={{ position: 'relative' }}> {/* Thêm relative để đặt nút xóa */}
                  <CardContent sx={{ pb: 1, pr: 5 }}> {/* Padding phải để tránh chữ đè lên nút xóa */}
                    <Typography variant="subtitle1" fontWeight="bold">{item.title}</Typography>
                    <Chip label={`${item.cost} điểm`} size="small" color="primary" variant="outlined" sx={{ mt: 1 }} />
                  </CardContent>
                  
                  {/* --- NÚT XÓA --- */}
                  <Box sx={{ position: 'absolute', top: 5, right: 5 }}>
                    <Tooltip title="Xóa khỏi cửa hàng">
                        <IconButton 
                            size="small" 
                            color="error"
                            onClick={() => handleDelete(item.reward_id, item.title)}
                        >
                            <DeleteIcon />
                        </IconButton>
                    </Tooltip>
                  </Box>
                  {/* -------------- */}

                </Card>
              </Grid>
            ))}
            {activeRewards.length === 0 && (
              <Grid item xs={12}>
                <Typography color="text.secondary" fontStyle="italic">Chưa có món quà nào. Hãy tạo ngay bên trái!</Typography>
              </Grid>
            )}
          </Grid>
        </Grid>

      </Grid>
    </Container>
  );
}