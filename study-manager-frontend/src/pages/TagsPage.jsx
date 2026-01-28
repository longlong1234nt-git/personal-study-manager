// src/pages/TagsPage.jsx
import React, { useState, useEffect } from 'react';
import { createTag, getTags, deleteTag } from '../services/tagService';

// --- 1. IMPORT SOCKET ---
import { socket } from '../services/socketService';
// ------------------------

// MUI Imports
import {
  Container, Grid, Paper, Typography, TextField, Button,
  Box, IconButton, Skeleton, Alert, Stack, Tooltip
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

// Icons
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import AddIcon from '@mui/icons-material/Add';
import ColorLensIcon from '@mui/icons-material/ColorLens';
import SaveIcon from '@mui/icons-material/Save';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import DeleteIcon from '@mui/icons-material/Delete';

// Các màu gợi ý sẵn
const PRESET_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#10b981', '#06b6d4',
  '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#64748b',
];

export default function TagsPage() {
  const theme = useTheme();
  const [tags, setTags] = useState([]);
  const [tagName, setTagName] = useState('');
  const [color, setColor] = useState('#3b82f6'); // Mặc định Blue
  const [isLoading, setIsLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');

  // Load dữ liệu ban đầu
  useEffect(() => {
    fetchTags();
    
    // --- 2. LẮNG NGHE SOCKET ---
    const handleUpdate = (payload) => {
      // Khi có sự kiện liên quan đến TAG (Create/Delete), tải lại danh sách
      if (payload.type === 'TAG') {
        console.log("🔔 Tag update received:", payload);
        fetchTags();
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
    // ---------------------------
  }, []);

  async function fetchTags() {
    try {
      // Chỉ hiện loading lần đầu
      if (tags.length === 0) setIsLoading(true);
      
      const res = await getTags();
      const list = res?.data?.items || res?.data || [];
      setTags(Array.isArray(list) ? [...list].sort((a, b) => (a.tag_name || '').localeCompare(b.tag_name || '')) : []);
    } catch (err) {
      console.error('Lỗi khi tải danh sách nhãn:', err);
      setMsg('Không tải được danh sách nhãn.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!tagName.trim()) return;
    setMsg('');
    try {
      setSubmitting(true);
      await createTag({ tag_name: tagName.trim(), color_code: color });
      setTagName('');
      // Không cần gọi fetchTags() ở đây nữa nếu backend đã emit socket
      // Nhưng gọi thêm cũng không sao (để phản hồi nhanh hơn cho chính người tạo)
      await fetchTags(); 
    } catch (err) {
      setMsg('Tạo nhãn thất bại. Có thể tên đã tồn tại.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteTag(tagId, tagName) {
    if (window.confirm(`Bạn có chắc muốn xóa nhãn "${tagName}" không?`)) {
      try {
        await deleteTag(tagId);
        // Tương tự, socket sẽ lo việc update, nhưng ta xóa luôn ở client để nhanh
        setTags(prevTags => prevTags.filter(tag => tag.tag_id !== tagId));
      } catch (err) {
        console.error('Lỗi khi xóa nhãn:', err);
        setMsg('Xóa nhãn thất bại. Vui lòng thử lại.');
      }
    }
  }

  // ... (Phần render giữ nguyên) ...
  return (
    <Box sx={{ bgcolor: '#F4F6F8', minHeight: '100vh', py: 4 }}>
      <Container maxWidth="lg">
        
        {/* Header */}
        <Box display="flex" alignItems="center" gap={2} mb={4}>
          <LocalOfferIcon sx={{ fontSize: 40, color: 'primary.main' }} />
          <Box>
            <Typography variant="h4" fontWeight={800} color="text.primary">Quản lý Nhãn</Typography>
            <Typography variant="body2" color="text.secondary">Phân loại công việc và tài liệu học tập</Typography>
          </Box>
        </Box>

        {msg && <Alert severity="error" sx={{ mb: 3 }} onClose={() => setMsg('')}>{msg}</Alert>}

        <Grid container spacing={3}>
          
          {/* CỘT TRÁI: FORM TẠO */}
          <Grid item xs={12} md={4}>
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid', borderColor: 'divider', position: 'sticky', top: 24 }}>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                Thêm nhãn mới
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={3}>
                Tạo nhãn để đánh dấu màu sắc cho các công việc.
              </Typography>

              <form onSubmit={handleSubmit}>
                <Stack spacing={3}>
                  <TextField
                    label="Tên nhãn"
                    placeholder="VD: Toán cao cấp, Quan trọng..."
                    value={tagName}
                    onChange={(e) => setTagName(e.target.value)}
                    fullWidth
                    required
                    disabled={submitting}
                    InputProps={{
                      startAdornment: (
                        <LocalOfferIcon color="action" sx={{ mr: 1, opacity: 0.7 }} />
                      ),
                    }}
                  />

                  <Box>
                    <Typography variant="subtitle2" gutterBottom>Chọn màu</Typography>
                    <Box display="flex" gap={1} flexWrap="wrap" mb={2}>
                      {PRESET_COLORS.map((c) => (
                        <Box
                          key={c}
                          onClick={() => setColor(c)}
                          sx={{
                            width: 28, height: 28,
                            bgcolor: c,
                            borderRadius: '50%',
                            cursor: 'pointer',
                            border: color === c ? '3px solid #fff' : '1px solid transparent',
                            boxShadow: color === c ? `0 0 0 2px ${c}` : 'none',
                            transition: 'transform 0.1s',
                            '&:hover': { transform: 'scale(1.1)' }
                          }}
                        />
                      ))}
                    </Box>
                    
                    <Box display="flex" alignItems="center" gap={2} p={1} border="1px dashed" borderColor="divider" borderRadius={2}>
                      <input
                        type="color"
                        id="color-picker"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        style={{ width: 40, height: 40, padding: 0, border: 'none', background: 'none', cursor: 'pointer' }}
                      />
                      <Box>
                        <Typography variant="caption" display="block" color="text.secondary">Màu tùy chỉnh</Typography>
                        <Typography variant="body2" fontFamily="monospace" fontWeight={600}>{color}</Typography>
                      </Box>
                    </Box>
                  </Box>

                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={submitting || !tagName.trim()}
                    startIcon={<SaveIcon />}
                    sx={{ borderRadius: 2 }}
                  >
                    {submitting ? 'Đang tạo...' : 'Tạo nhãn'}
                  </Button>
                </Stack>
              </form>
            </Paper>
          </Grid>

          {/* CỘT PHẢI: DANH SÁCH */}
          <Grid item xs={12} md={8}>
            {isLoading ? (
              <Grid container spacing={2}>
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Grid item xs={12} sm={6} key={i}>
                    <Skeleton variant="rounded" height={60} />
                  </Grid>
                ))}
              </Grid>
            ) : (!tags || tags.length === 0) ? (
              <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 3, bgcolor: 'transparent' }} elevation={0}>
                 <SearchOffIcon sx={{ fontSize: 60, color: 'text.disabled', mb: 1 }} />
                 <Typography variant="h6" color="text.secondary">Chưa có nhãn nào</Typography>
                 <Typography variant="body2" color="text.disabled">Hãy tạo nhãn đầu tiên bên cột trái.</Typography>
              </Paper>
            ) : (
              <Box>
                <Typography variant="h6" fontWeight={700} gutterBottom sx={{ mb: 2 }}>
                  Danh sách ({tags.length})
                </Typography>
                <Grid container spacing={2}>
                  {tags.map((tag) => {
                    const c = tag.color_code || '#666';
                    return (
                      <Grid item xs={12} sm={6} lg={4} key={tag.tag_id}>
                        <Paper
                          elevation={0}
                          sx={{
                            p: 2,
                            borderRadius: 2,
                            border: '1px solid',
                            borderColor: 'divider',
                            borderLeft: `6px solid ${c}`,
                            bgcolor: '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            transition: 'all 0.2s',
                            '&:hover': {
                              transform: 'translateY(-2px)',
                              boxShadow: theme.shadows[2]
                            }
                          }}
                        >
                          <Box>
                            <Typography variant="subtitle1" fontWeight={700} sx={{ color: 'text.primary' }}>
                              {tag.tag_name}
                            </Typography>
                            <Box display="flex" alignItems="center" gap={1}>
                              <ColorLensIcon sx={{ fontSize: 14, color: c }} />
                              <Typography variant="caption" fontFamily="monospace" color="text.secondary">
                                {c}
                              </Typography>
                            </Box>
                          </Box>
                          
                          <Tooltip title="Xóa nhãn">
                            <IconButton 
                              size="small" 
                              color="error" 
                              onClick={() => handleDeleteTag(tag.tag_id, tag.tag_name)}
                            >
                               <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          
                        </Paper>
                      </Grid>
                    );
                  })}
                </Grid>
              </Box>
            )}
          </Grid>

        </Grid>
      </Container>
    </Box>
  );
}