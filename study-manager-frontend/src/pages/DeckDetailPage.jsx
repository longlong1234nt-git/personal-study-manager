// src/pages/DeckDetailPage.jsx
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  getDeckById, listCardsInDeck, listDueInDeck,
  createCard, deleteCard, reviewCard,
} from '../services/deckService';

import {
  getTags, getTagsForDeck, attachTagToDeck, detachTagFromDeck,
} from '../services/tagService';

import { socket } from '../services/socketService';

import {
  Container, Grid, Paper, Typography, Button, Box, TextField, 
  Chip, IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  FormControl, InputLabel, Select, MenuItem, Stack, Divider, Tooltip, Alert
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';


import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import FlipCameraAndroidIcon from '@mui/icons-material/FlipCameraAndroid';
import SchoolIcon from '@mui/icons-material/School';

const toArray = (x) =>
  Array.isArray(x) ? x : (Array.isArray(x?.data) ? x.data : (x?.data?.items ?? []));//or trả về mảng rỗng
const getFront = (c) => c?.front_text ?? c?.front ?? '';
const getBack  = (c) => c?.back_text  ?? c?.back  ?? '';

function TagChip({ tag, onRemove }) {
  const color = tag?.color_code || '#666';
  return (
    <Chip
      label={tag.tag_name}
      onDelete={onRemove}
      size="small"
      variant="outlined"
      sx={{
        borderColor: alpha(color, 0.3),
        color: color,
        bgcolor: alpha(color, 0.05),
        '& .MuiChip-deleteIcon': { color: alpha(color, 0.7), '&:hover': { color } }
      }}
    />
  );
}

function FlashcardItem({ card, onDelete }) {
  const [isFlipped, setIsFlipped] = useState(false);

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
  };

  const handleDelete = (e) => {
    e.stopPropagation(); 
    onDelete(card.card_id);
  };

  return (
    <Paper 
      variant="outlined" 
      onClick={handleFlip}
      sx={{ 
        p: 2, 
        display: 'flex', 
        justifyContent: 'space-between', 
        gap: 2, 
        cursor: 'pointer',
        transition: 'all 0.2s',
        bgcolor: isFlipped ? '#fff8e1' : '#fff',
        '&:hover': { boxShadow: 2 }
      }}
    >
      <Box flex={1}>
        <Typography variant="caption" color="text.disabled" display="block" mb={0.5} textTransform="uppercase" fontSize={10}>
          {isFlipped ? 'Mặt sau (Back)' : 'Mặt trước (Front)'}
        </Typography>
        <Typography variant="subtitle1" fontWeight={isFlipped ? 400 : 600} color={isFlipped ? "text.primary" : "primary.main"} sx={{ whiteSpace: 'pre-wrap' }}>
          {isFlipped ? getBack(card) : getFront(card)}
        </Typography>
        {isFlipped && card.note && (
          <Typography variant="caption" color="text.secondary" display="block" mt={1} fontStyle="italic" sx={{ borderTop: '1px dashed #ccc', pt: 0.5 }}>
            Note: {card.note}
          </Typography>
        )}
      </Box>
      <Box display="flex" flexDirection="column" justifyContent="space-between" alignItems="center">
         <FlipCameraAndroidIcon color="action" fontSize="small" sx={{ opacity: 0.5 }} />
         <IconButton size="small" color="error" onClick={handleDelete}>
            <DeleteOutlineIcon fontSize="small" />
         </IconButton>
      </Box>
    </Paper>
  );
}

//chuẩn bị bộ nhớ, var let thường mất khi render lại ui nên sử dụng hook để lưu giữ liệu
export default function DeckDetailPage() {
  const { deckId } = useParams();
  const theme = useTheme();
  // /syntax:const [tên_biến, hàm_để_sửa_biến] = useState(giá_trị_ban_đầu);

  //data
  const [deck, setDeck]   = useState(null);
  const [cards, setCards] = useState([]);
  const [due, setDue]     = useState([]);
//ui
  const [msg, setMsg]       = useState('');
  const [loading, setLoading] = useState(true);
//form inputs
  const [front, setFront] = useState('');
  const [back,  setBack]  = useState('');
  const [note,  setNote]  = useState('');

  const [deckTags, setDeckTags] = useState([]);
  const [allTags, setAllTags]   = useState([]);
  const [showTagPicker, setShowTagPicker] = useState(false);
  const [selectedTagId, setSelectedTagId] = useState('');
  const [tagBusy, setTagBusy] = useState(false);

  async function loadDeck() {
    const d = await getDeckById(deckId);
    setDeck(d?.data || d);
  }
  async function loadCards() {
    const rows = await listCardsInDeck(deckId);
    setCards(toArray(rows));
  }
  async function loadDue() {
    try {
      const rows = await listDueInDeck(deckId, 20);
      setDue(toArray(rows));
    } catch (e) {
      const st = e?.response?.status;
      if (st === 404 || st === 501) setDue([]);
      else throw e;
    }
  }
  async function loadDeckTags() {
    const res = await getTagsForDeck(deckId);
    setDeckTags(toArray(res));
  }
  async function loadAllTags() {
    const res = await getTags();
    const list = toArray(res);
    setAllTags([...list].sort((a, b) => (a.tag_name || '').localeCompare(b.tag_name || '')));
  }
  async function loadAll() {
    if (!deck) setLoading(true);
    setMsg('');
    try {
      await loadDeck();
      await Promise.all([loadCards(), loadDue(), loadDeckTags(), loadAllTags()]);
    } catch (e) {
      if (e?.response?.status === 404) setMsg('Deck không tồn tại.');
      else setMsg('Lỗi tải dữ liệu.');
    } finally {
      setLoading(false);
    }
  }
  
  // socket
  useEffect(() => { 
    loadAll(); 

    const handleUpdate = (payload) => {
      // TH1: Thay đổi THẺ trong DECK này
      if (payload.type === 'CARD' && String(payload.deckId) === String(deckId)) {
          console.log("🔔 Card update received:", payload);
          loadCards();
          loadDue();
      }
      // TH2: Thay đổi thông tin DECK này (vd: đổi tên)
      if (payload.type === 'DECK' && String(payload.data?.deck_id) === String(deckId)) {
          console.log("🔔 Deck info update received:", payload);
          loadDeck();
      }
      // TH3: Thay đổi TAG (có thể ảnh hưởng list tag)
      if (payload.type === 'TAG') {
          loadAllTags();
          loadDeckTags();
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
  }, [deckId]);

  async function onCreateCard(e) {
    e.preventDefault();
    setMsg('');
    try {
      await createCard(deckId, { front, back, note });
      setFront(''); setBack(''); setNote('');
      await loadCards();
    } catch (e) {
      setMsg(e?.response?.data?.message || 'Không tạo được thẻ.');
    }
  }

  async function onDeleteCard(card_id) {
    if (!window.confirm('Xoá thẻ này?')) return;
    try {
      await deleteCard(deckId, card_id);
      setCards(prev => prev.filter(c => c.card_id !== card_id));
    } catch { setMsg('Không xoá được thẻ.'); }
  }

  async function onGrade(card_id, quality) {
    try {
      await reviewCard(card_id, quality);
      await loadDue();
    } catch { setMsg('Lỗi review thẻ.'); }
  }

  // Tag Actions
  async function handleAttachTag() {
    if (!selectedTagId) return;
    setTagBusy(true);
    try {
      await attachTagToDeck(deckId, selectedTagId);
      await loadDeckTags();
      setShowTagPicker(false);
    } catch { alert('Gắn nhãn thất bại.'); } finally { setTagBusy(false); }
  }
  async function handleDetachTag(tagId) {
    setTagBusy(true);
    try {
      await detachTagFromDeck(deckId, tagId);
      setDeckTags(prev => prev.filter(t => t.tag_id !== tagId));
    } catch { alert('Tháo nhãn thất bại.'); } finally { setTagBusy(false); }
  }

  
  if (loading) return <Box p={4}>Đang tải...</Box>;
  if (!deck) return <Box p={4}>Không tìm thấy deck.</Box>;

  return (
    <Box sx={{ bgcolor: '#F4F6F8', minHeight: '100vh', py: 4 }}>
      <Container maxWidth="lg">
        
        {/* HEADER */}
        <Box mb={3}>
           <Button component={Link} to="/decks" startIcon={<ArrowBackIcon />} sx={{ mb: 1, color: 'text.secondary' }}>
             Danh sách bộ thẻ
           </Button>
           <Box display="flex" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" gap={2}>
              <Box>
                <Typography variant="h4" fontWeight={800} color="primary.main">{deck.deck_name}</Typography>
                <Typography color="text.secondary">{deck.description || 'Chưa có mô tả'}</Typography>
              </Box>
              
              {/* Tags Bar */}
              <Paper elevation={0} sx={{ p: 1, px: 2, borderRadius: 4, display: 'flex', alignItems: 'center', gap: 1, bgcolor: '#fff' }}>
                 <LocalOfferIcon color="action" fontSize="small" />
                 {deckTags.length > 0 ? deckTags.map(t => (
                   <TagChip key={t.tag_id} tag={t} onRemove={() => handleDetachTag(t.tag_id)} />
                 )) : <Typography variant="caption" color="text.disabled">Chưa có tag</Typography>}
                 <IconButton size="small" onClick={() => { setSelectedTagId(''); setShowTagPicker(true); }}>
                    <AddIcon fontSize="small" />
                 </IconButton>
              </Paper>
           </Box>
        </Box>

        {msg && <Alert severity="error" sx={{ mb: 3 }}>{msg}</Alert>}

        <Grid container spacing={3}>
          {/* LEFT COL: Add Card & Review */}
          <Grid item xs={12} md={5}>
              
             {/* CREATE CARD FORM */}
             <Paper elevation={0} sx={{ p: 3, borderRadius: 3, mb: 3, border: '1px solid', borderColor: 'divider' }}>
               <Typography variant="subtitle2" fontWeight={700} gutterBottom display="flex" alignItems="center" gap={1}>
                 <AddIcon fontSize="small"/> THÊM THẺ MỚI
               </Typography>
               <form onSubmit={onCreateCard}>
                 <Stack spacing={2}>
                   <TextField 
                     label="Mặt trước (Front)" 
                     placeholder="Từ vựng / Câu hỏi"
                     value={front} onChange={e=>setFront(e.target.value)} 
                     required fullWidth size="small"
                     multiline maxRows={4}
                   />
                   <TextField 
                     label="Mặt sau (Back)" 
                     placeholder="Định nghĩa / Đáp án"
                     value={back} onChange={e=>setBack(e.target.value)} 
                     required fullWidth size="small"
                     multiline maxRows={6}
                   />
                   <TextField 
                     label="Ghi chú (Note)" 
                     value={note} onChange={e=>setNote(e.target.value)} 
                     fullWidth size="small"
                   />
                   <Button type="submit" variant="contained" fullWidth>Thêm vào bộ</Button>
                 </Stack>
               </form>
             </Paper>

             {/* DUE REVIEW LIST */}
             <Paper elevation={0} sx={{ p: 0, borderRadius: 3, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
                <Box sx={{ bgcolor: alpha(theme.palette.warning.main, 0.1), p: 2 }}>
                   <Typography variant="h6" fontWeight={700} color="warning.dark" display="flex" alignItems="center" gap={1}>
                      <SchoolIcon /> Cần ôn tập ({due.length})
                   </Typography>
                </Box>
                <Box p={2} sx={{ maxHeight: 600, overflowY: 'auto' }}>
                   {due.length === 0 ? (
                      <Typography variant="body2" color="text.secondary" align="center" py={2}>
                         Tuyệt vời! Bạn đã hoàn thành ôn tập.
                      </Typography>
                   ) : (
                      <Stack spacing={2}>
                        {due.map(c => (
                           <Paper key={c.card_id} variant="outlined" sx={{ p: 2, bgcolor: '#fff' }}>
                              <Typography variant="subtitle1" fontWeight={600} gutterBottom>{getFront(c)}</Typography>
                              <Divider sx={{ my: 1, borderStyle: 'dashed' }} />
                              <Typography variant="body2" color="text.secondary" gutterBottom>{getBack(c)}</Typography>
                              
                              <Typography variant="caption" display="block" mt={2} mb={0.5} color="text.disabled">Đánh giá độ khó:</Typography>
                              <Box display="flex" justifyContent="space-between" gap={0.5}>
                                 {[0,1,2,3,4,5].map(q => (
                                    <Tooltip key={q} title={`Mức độ: ${q}`}>
                                       <Button 
                                          size="small" 
                                          variant="outlined" 
                                          color={q >= 3 ? "success" : "warning"}
                                          onClick={() => onGrade(c.card_id, q)}
                                          sx={{ minWidth: 32, p: 0 }}
                                       >
                                          {q}
                                       </Button>
                                     </Tooltip>
                                 ))}
                              </Box>
                           </Paper>
                        ))}
                      </Stack>
                   )}
                </Box>
             </Paper>
          </Grid>

          {/* RIGHT COL: All Cards List */}
          <Grid item xs={12} md={7}>
             <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
                <Box p={2} borderBottom="1px solid" borderColor="divider">
                   <Typography variant="h6" fontWeight={700}>Danh sách thẻ ({cards.length})</Typography>
                </Box>
                <Box p={2}>
                   {cards.length === 0 ? (
                      <Typography align="center" color="text.secondary">Chưa có thẻ nào.</Typography>
                   ) : (
                      <Grid container spacing={2}>
                         {cards.map(c => (
                            <Grid item xs={12} key={c.card_id}>
                               <FlashcardItem card={c} onDelete={onDeleteCard} />
                            </Grid>
                         ))}
                      </Grid>
                   )}
                </Box>
             </Paper>
          </Grid>
        </Grid>

        {/* Dialog Tag Picker */}
        <Dialog open={showTagPicker} onClose={() => setShowTagPicker(false)} maxWidth="xs" fullWidth>
           <DialogTitle>Gắn nhãn cho bộ thẻ</DialogTitle>
           <DialogContent>
              <FormControl fullWidth sx={{ mt: 1 }}>
                 <InputLabel size="small">Chọn nhãn</InputLabel>
                 <Select 
                   value={selectedTagId} 
                   label="Chọn nhãn" 
                   onChange={(e) => setSelectedTagId(e.target.value)} 
                   size="small"
                 >
                    {allTags.map(t => (
                       <MenuItem key={t.tag_id} value={t.tag_id}>
                          <Box display="flex" alignItems="center" gap={1}>
                             <Box width={12} height={12} borderRadius="50%" bgcolor={t.color_code || '#ccc'} />
                             {t.tag_name}
                          </Box>
                       </MenuItem>
                    ))}
                 </Select>
              </FormControl>
           </DialogContent>
           <DialogActions>
              <Button onClick={() => setShowTagPicker(false)}>Hủy</Button>
              <Button variant="contained" onClick={handleAttachTag} disabled={!selectedTagId || tagBusy}>Lưu</Button>
           </DialogActions>
        </Dialog>

      </Container>
    </Box>
  );
}