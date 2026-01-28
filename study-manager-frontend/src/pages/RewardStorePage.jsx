import React, { useEffect, useState } from 'react';
import { 
  Box, Typography, Grid, Card, CardContent, CardActions, Button, 
  Chip, Container, CircularProgress, Alert, Paper 
} from '@mui/material';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import StarsIcon from '@mui/icons-material/Stars';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';

import { getRewards, redeemReward } from '../services/rewardService';
import { getProfile } from '../services/userService';
// 1. IMPORT SOCKET (Đảm bảo bạn import đúng đường dẫn file socket của bạn)
import { socket } from '../services/socketService';
// Nếu bạn chưa có file export socket riêng, bạn có thể bỏ qua bước real-time này và chỉ cần F5 trang.

export default function RewardStorePage() {
  const [rewards, setRewards] = useState([]);
  const [myPoints, setMyPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const fetchData = async () => {
    try {
      // setLoading(true); // Không set loading ở đây để tránh nháy màn hình khi update ngầm
      const [rewardsData, userData] = await Promise.all([
        getRewards(),
        getProfile()
      ]);
      setRewards(rewardsData);
      setMyPoints(userData.points || 0);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    // 2. LẮNG NGHE SỰ KIỆN CỘNG ĐIỂM TỪ SERVER
    if (socket) {
        socket.on('points_updated', (data) => {
            console.log("Nhận được điểm mới:", data);
            // Cách 1: Cộng trực tiếp vào state (Nhanh nhất)
            setMyPoints(prev => prev + data.added);
            
            // Cách 2: Gọi lại API để đồng bộ chính xác (Chậm hơn xíu nhưng an toàn)
            // fetchData(); 
            
            setMsg({ type: 'success', text: `Chúc mừng! Bạn vừa nhận được ${data.added} điểm.` });
        });
    }

    // Cleanup khi thoát trang
    return () => {
        if (socket) socket.off('points_updated');
    };
  }, []);
  
  const handleRedeem = async (reward) => {
    if (!window.confirm(`Bạn muốn đổi "${reward.title}" với giá ${reward.cost} điểm?`)) return;

    try {
      await redeemReward(reward.reward_id);
      setMsg({ type: 'success', text: 'Đổi quà thành công! Chờ phụ huynh duyệt nhé.' });
      fetchData(); // Tải lại để trừ điểm
    } catch (error) {
      setMsg({ type: 'error', text: error.response?.data?.message || 'Lỗi đổi quà' });
    }
  };

  if (loading) return <Box p={4} display="flex" justify="center"><CircularProgress /></Box>;

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* HEADER: HIỂN THỊ ĐIỂM */}
      <Paper 
        elevation={3} 
        sx={{ 
          p: 3, mb: 4, 
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between'
        }}
      >
        <Box>
          <Typography variant="h4" fontWeight="bold">Cửa Hàng Đổi Quà 🎁</Typography>
          <Typography variant="subtitle1">Học chăm chỉ - Good things take time!</Typography>
        </Box>
        <Box sx={{ textAlign: 'right' }}>
          <Typography variant="h6">Điểm của bạn</Typography>
          <Chip 
            icon={<StarsIcon sx={{ color: '#FFD700 !important' }} />} 
            label={`${myPoints} Điểm`} 
            sx={{ 
              bgcolor: 'white', color: '#333', fontWeight: 'bold', fontSize: '1.2rem', py: 2.5, px: 1 
            }} 
          />
        </Box>
      </Paper>

      {msg.text && <Alert severity={msg.type} sx={{ mb: 3 }} onClose={() => setMsg({})}>{msg.text}</Alert>}

      {/* DANH SÁCH QUÀ */}
      <Typography variant="h5" gutterBottom fontWeight="bold" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <LocalOfferIcon color="primary" /> Danh sách phần thưởng
      </Typography>
      
      {rewards.length === 0 ? (
        <Typography color="text.secondary">Chưa có phần thưởng nào. Nhờ bố mẹ tạo thêm nhé!</Typography>
      ) : (
        <Grid container spacing={3}>
          {rewards.map((item) => (
            <Grid item xs={12} sm={6} md={4} key={item.reward_id}>
              <Card sx={{ 
                height: '100%', display: 'flex', flexDirection: 'column',
                border: item.status === 'pending' ? '1px dashed orange' : '1px solid #eee',
                opacity: item.status === 'approved' ? 0.7 : 1
              }}>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Typography variant="h6" fontWeight="bold" gutterBottom>
                    {item.title}
                  </Typography>
                  <Chip 
                    label={`${item.cost} điểm`} 
                    color="primary" 
                    size="small" 
                    variant="outlined" 
                    sx={{ fontWeight: 'bold' }}
                  />
                  
                  <Box mt={2}>
                    {item.status === 'pending' && (
                      <Chip icon={<HourglassEmptyIcon />} label="Đang chờ duyệt" color="warning" size="small" />
                    )}
                    {item.status === 'approved' && (
                      <Chip icon={<CheckCircleIcon />} label="Đã duyệt / Đã dùng" color="success" size="small" />
                    )}
                  </Box>
                </CardContent>

                <CardActions sx={{ p: 2, pt: 0 }}>
                  {item.status === 'available' ? (
                    <Button 
                      variant="contained" 
                      fullWidth 
                      disabled={myPoints < item.cost}
                      onClick={() => handleRedeem(item)}
                      sx={{ 
                        bgcolor: myPoints >= item.cost ? '#667eea' : '#ccc',
                        '&:hover': { bgcolor: '#764ba2' }
                      }}
                    >
                      {myPoints >= item.cost ? 'Đổi Ngay' : 'Không đủ điểm'}
                    </Button>
                  ) : (
                    <Button variant="outlined" disabled fullWidth>
                      {item.status === 'pending' ? 'Đã đổi' : 'Hoàn tất'}
                    </Button>
                  )}
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
}