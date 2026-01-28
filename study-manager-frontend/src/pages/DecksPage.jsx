// src/pages/DecksPage.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getDecks, createDeck, deleteDeck } from '../services/deckService';
import * as tagService from '../services/tagService';

import { socket } from '../services/socketService';


import {
  Container, Grid, Card, CardContent, CardActions, Typography,
  Button, Box, TextField, Chip, IconButton, Skeleton, Paper,
  Tooltip, Alert
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

import StyleIcon from '@mui/icons-material/Style';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';

// --- Helpers . Hàm này giúp "mò" đúng cái mảng ta cần.
// Hàm này sinh ra vì dữ liệu trả về từ Backend đôi khi không nhất quán
function pickArray(raw) {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.rows)) return raw.rows;
  if (Array.isArray(raw?.items)) return raw.items;
  return [];
}

function normTag(x) {
  const t = x?.tag ?? x;
  return {
    tag_id: t.tag_id ?? t.id ?? t.tagId ?? t.TagId ?? null,
    tag_name: t.tag_name ?? t.name ?? t.TagName ?? String(t),
    color_code: t.color_code ?? t.color ?? '#666',
  };
}

function extractDeckTags(deck) {
  let arr = [];
  if (Array.isArray(deck?.tags)) arr = deck.tags;
  else if (Array.isArray(deck?.Tags)) arr = deck.Tags;
  else if (Array.isArray(deck?.tag_list)) arr = deck.tag_list;
  else if (Array.isArray(deck?.tags_arr)) arr = deck.tags_arr;
  return arr.map(normTag).filter(t => t.tag_name);
}

function TagChip({ tag }) {
  const color = tag?.color_code || '#666';
  return (
    <Chip
      label={tag.tag_name}
      size="small"
      variant="outlined"
      sx={{
        height: 22,
        fontSize: '0.7rem',
        borderColor: alpha(color, 0.3),
        color: color,
        bgcolor: alpha(color, 0.05),
        mr: 0.5, mb: 0.5
      }}
    />
  );
}

export default function DecksPage() {
  // Biến decks lưu danh sách, setDecks là hàm để sửa biến đó
  const theme = useTheme();
  const [decks, setDecks] = useState([]);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tagsMap, setTagsMap] = useState({});

  async function fetchDecks() {
    try {
      // Chỉ hiện loading lần đầu
      if (decks.length === 0) setLoading(true);
      setMsg('');
      const rows = await getDecks();//goi service
      const list = pickArray(rows);
      setDecks(list);//update and redraw ui
    } catch (e) {
      console.error('[decks][list] error:', e);
      setMsg('Không tải được danh sách bộ thẻ.');
      setDecks([]);
    } finally {
      setLoading(false);
    }
  }
  
  useEffect(() => { 
    fetchDecks(); 

    // socket
    const handleUpdate = (payload) => {
      if (payload.type === 'DECK') {
        console.log("🔔 Deck update received:", payload);
        fetchDecks();
      }
    };

    if (socket) {
      socket.on('data_updated', handleUpdate);//bật socket
    }

    return () => {
      if (socket) {
        socket.off('data_updated', handleUpdate);//tat khi client out
      }
    };
  }, []);

  // --- Lazy load tags ---
  useEffect(() => {
    const need = decks
      .filter(d => extractDeckTags(d).length === 0 && !tagsMap[d.deck_id])
      .map(d => d.deck_id);

    if (need.length === 0 || typeof tagService.getTagsForDeck !== 'function') return;

    (async () => {
      try {
        const pairs = await Promise.all(
          need.map(async (id) => {
            try {
              const res = await tagService.getTagsForDeck(id);
              const arr = pickArray(res).map(normTag);
              return [id, arr];
            } catch { return [id, []]; }
          })
        );
        setTagsMap(prev => Object.assign({}, prev, Object.fromEntries(pairs)));
      } catch (e) { console.warn(e); }
    })();
  }, [decks]);

  // --- Actions ---
  async function onCreate(e) {
    e.preventDefault();
    setMsg('');
    const deck_name = name.trim();
    if (!deck_name) return;

    setSaving(true);
    try {
      await createDeck({ deck_name, description: desc || null });
      // Socket sẽ tự update, nhưng gọi thủ công để phản hồi nhanh
      await fetchDecks();
      setName('');
      setDesc('');
    } catch (e) {
      setMsg(e?.response?.data?.message || 'Tạo bộ thẻ thất bại.');
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(id) {
    if (!window.confirm('Bạn có chắc muốn xoá bộ thẻ này? Tất cả thẻ con sẽ bị mất.')) return;
    try {
      await deleteDeck(id);
      // Cập nhật UI ngay lập tức
      setDecks(prev => prev.filter(d => d.deck_id !== id));
      setTagsMap(prev => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
    } catch (e) {
      setMsg('Xoá thất bại.');
    }
  }

  // --- Loading State ---
  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Skeleton width={200} height={40} sx={{ mb: 2 }} />
        <Skeleton variant="rounded" height={100} sx={{ mb: 4 }} />
        <Grid container spacing={2}>
          {[1, 2, 3, 4].map(i => <Grid item xs={12} sm={6} key={i}><Skeleton variant="rounded" height={150} /></Grid>)}
        </Grid>
      </Container>
    );
  }

  return (
    <Box sx={{
      bgcolor: '#F4F6F8', minHeight: '100vh', py: 4, background: 'url(/images/greybackground.jpg)',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      backgroundAttachment: 'fixed'
    }}>
      <Container maxWidth="md">

        {/* Header */}
        <Box display="flex" alignItems="center" gap={2} mb={3}>
          <StyleIcon sx={{ fontSize: 40, color: 'primary.main' }} />
          <Box>
            <Typography variant="h4" fontWeight={800}>Bộ thẻ (Decks)</Typography>
            <Typography variant="body2" color="text.secondary">Quản lý các bộ flashcard của bạn</Typography>
          </Box>
        </Box>

        {msg && <Alert severity="error" sx={{ mb: 3 }}>{msg}</Alert>}

        {/* Form Tạo mới */}
        <Paper elevation={0} sx={{
          p: 3, mb: 4, borderRadius: 3, border: '1px solid', borderColor: 'divider', background: 'url(/images/greybackground.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed'
        }}>
          <Typography variant="subtitle2" fontWeight={700} gutterBottom>TẠO BỘ THẺ MỚI</Typography>
          <Box component="form" onSubmit={onCreate} display="flex" gap={2} flexDirection={{ xs: 'column', sm: 'row' }}>
            <TextField
              size="small"
              label="Tên bộ thẻ"
              placeholder="VD: Từ vựng IELTS"
              value={name}
              onChange={e => setName(e.target.value)}
              required
              fullWidth
              sx={{ flex: 1, }}
            />
            <TextField
              size="small"
              label="Mô tả"
              placeholder="VD: Chương 1, 2..."
              value={desc}
              onChange={e => setDesc(e.target.value)}
              fullWidth
              sx={{ flex: 1 }}
            />
            <Button
              type="submit"
              variant="contained"
              disabled={saving}
              startIcon={<AddIcon />}
              sx={{ borderRadius: 2, px: 3, whiteSpace: 'nowrap' }}
            >
              {saving ? 'Đang tạo...' : 'Tạo'}
            </Button>
          </Box>
        </Paper>

        {/* Danh sách Decks */}
        {decks.length === 0 ? (
          <Box textAlign="center" py={6} sx={{ opacity: 0.6 }}>
            <StyleIcon sx={{ fontSize: 60, color: 'text.disabled', mb: 1 }} />
            <Typography>Chưa có bộ thẻ nào.</Typography>
          </Box>
        ) : (
          <Grid container spacing={3}>
            {decks.map(d => {
              const embedded = extractDeckTags(d);
              const tags = embedded.length ? embedded : (tagsMap[d.deck_id] || []);

              return (
                <Grid item xs={12} sm={6} key={d.deck_id}>
                  <Card
                    variant="outlined"
                    sx={{
                      height: '100%',
                      borderRadius: 3,
                      display: 'flex', flexDirection: 'column',
                      transition: 'transform 0.2s, box-shadow 0.2s',
                      '&:hover': { transform: 'translateY(-4px)', boxShadow: theme.shadows[4], borderColor: 'primary.light' }
                    }}
                  >
                    <CardContent sx={{ flex: 1, pb: 1 }}>
                      <Typography variant="h6" fontWeight={700} gutterBottom>
                        {d.deck_name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2, minHeight: '1.5em' }}>
                        {d.description || '(Không có mô tả)'}
                      </Typography>

                      <Box display="flex" alignItems="center" gap={0.5} flexWrap="wrap">
                        <LocalOfferIcon sx={{ fontSize: 14, color: 'text.disabled' }} />
                        {tags.length > 0 ? (
                          tags.map(t => <TagChip key={t.tag_id ?? t.tag_name} tag={t} />)
                        ) : (
                          <Typography variant="caption" color="text.disabled">Chưa gắn nhãn</Typography>
                        )}
                      </Box>
                    </CardContent>

                    <CardActions sx={{
                      justifyContent: 'flex-end', p: 2, pt: 0
                    }}>
                      <Tooltip title="Xoá bộ thẻ">
                        <IconButton size="small" onClick={() => onDelete(d.deck_id)} color="error">
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Button
                        component={Link}
                        to={`/decks/${d.deck_id}`}
                        size="small"
                        variant="contained"
                        endIcon={<ArrowForwardIcon />}
                        sx={{ borderRadius: 20, textTransform: 'none' }}
                      >
                        Chi tiết
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )}
      </Container>
    </Box>
  );
}