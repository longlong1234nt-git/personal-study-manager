import React, { useEffect, useState } from 'react';
import { 
  Container, Typography, Paper, List, ListItem, ListItemAvatar, 
  Avatar, ListItemText, Divider, CircularProgress, Alert 
} from '@mui/material';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import RedeemIcon from '@mui/icons-material/Redeem';
import HistoryIcon from '@mui/icons-material/History';
import { getActivityLogs } from '../services/userService';

export default function ActivityLogPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const data = await getActivityLogs();
        setLogs(data);
      } catch (error) {
        console.error("Lỗi tải log:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  // Helper chọn icon dựa trên hành động
  const getIcon = (action) => {
    if (action?.includes('Hoàn thành')) return <AssignmentTurnedInIcon />;
    if (action?.includes('Đổi quà')) return <RedeemIcon />;
    return <HistoryIcon />;
  };

  // Helper chọn màu icon
  const getColor = (action) => {
    if (action?.includes('Hoàn thành')) return '#4caf50'; // Xanh lá
    if (action?.includes('Đổi quà')) return '#ff9800';    // Cam
    return '#757575'; // Xám
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom fontWeight="bold" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <HistoryIcon fontSize="large" color="primary" /> Nhật Ký Hoạt Động
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Theo dõi lịch sử học tập và đổi thưởng của con.
      </Typography>

      {loading ? (
        <CircularProgress />
      ) : logs.length === 0 ? (
        <Alert severity="info">Chưa có hoạt động nào được ghi lại.</Alert>
      ) : (
        <Paper elevation={2}>
          <List>
            {logs.map((log, index) => (
              <React.Fragment key={log.log_id}>
                <ListItem alignItems="flex-start">
                  <ListItemAvatar>
                    <Avatar sx={{ bgcolor: getColor(log.action) }}>
                      {getIcon(log.action)}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={
                      <Typography variant="subtitle1" fontWeight="bold">
                        {log.action}
                      </Typography>
                    }
                    secondary={
                      <>
                        <Typography component="span" variant="body2" color="text.primary">
                          {log.description}
                        </Typography>
                        <br />
                        <Typography component="span" variant="caption" color="text.secondary">
                          {new Date(log.created_at).toLocaleString('vi-VN')}
                        </Typography>
                      </>
                    }
                  />
                </ListItem>
                {index < logs.length - 1 && <Divider variant="inset" component="li" />}
              </React.Fragment>
            ))}
          </List>
        </Paper>
      )}
    </Container>
  );
}