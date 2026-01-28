// src/services/tagService.js
import apiClient from './apiClient';

/** Lấy toàn bộ tag của người dùng */
export const getTags = () => apiClient.get('/tags');

/** Tạo tag mới */
export const createTag = (payload) => apiClient.post('/tags', payload);

/** Xóa tag (THÊM DÒNG NÀY ĐỂ SỬA LỖI) */
export const deleteTag = (tagId) => apiClient.delete(`/tags/${tagId}`);

/** Chuẩn hoá + kiểm tra loại item */
const normType = (t) => {
  const s = String(t || '').toLowerCase();
  const allowed = new Set(['task', 'note', 'flashcard', 'deck', 'exam']);
  if (!allowed.has(s)) throw new Error('itemType không hợp lệ (task|note|flashcard|deck|exam)');
  return s;
};

/** Lấy các tag đang gắn trên một item bất kỳ */
export const getTagsForItem = (itemType, itemId) =>
  apiClient.get(`/tags/${normType(itemType)}/${itemId}/tags`);

/** Gắn một tag vào item */
export const attachTag = (itemType, itemId, tagId) =>
  apiClient.post(`/tags/${normType(itemType)}/${itemId}/attach`, { tag_id: tagId });

/** Tháo một tag khỏi item (Lưu ý: cái này khác deleteTag ở trên) */
export const detachTag = (itemType, itemId, tagId) =>
  apiClient.delete(`/tags/${normType(itemType)}/${itemId}/detach/${tagId}`);

/** Bulk: lấy tags cho nhiều item cùng lúc. 
 * Backend cần route: GET /api/tags/bulk?itemType=task&ids=1,2,3
 * Trả về dạng { [itemId]: Tag[] } (khuyến nghị)
 */
export const bulkGetTags = async (itemType, ids = []) => {
  const list = Array.isArray(ids) ? ids.filter(Boolean) : [];
  if (list.length === 0) {
    // Giữ API nhất quán: trả về object rỗng thay vì gọi mạng
    return { data: {} };
  }
  return apiClient.get('/tags/bulk', {
    params: { itemType: normType(itemType), ids: list.join(',') },
  });
};

/** Helper: chuyển { [itemId]: Tag[] } => Map<number, Tag[]> (nếu cần) */
export const toTagMap = (objOrAxiosRes) => {
  const src = objOrAxiosRes?.data ?? objOrAxiosRes ?? {};
  const m = new Map();
  Object.entries(src).forEach(([k, v]) => {
    m.set(Number(k), Array.isArray(v) ? v : []);
  });
  return m;
};

/** Toggle: nếu đang có tag -> tháo; nếu chưa có -> gắn. 
 * currentTags là mảng tags hiện tại của item (để xác định toggle).
 * Trả về 'attached' | 'detached'
 */
export async function toggleTag(itemType, itemId, tagId, currentTags = []) {
  const has = Array.isArray(currentTags) && currentTags.some(t => t.tag_id === tagId);
  if (has) {
    await detachTag(itemType, itemId, tagId);
    return 'detached';
  } else {
    await attachTag(itemType, itemId, tagId);
    return 'attached';
  }
}

/* ---------- Back-compat cho TASK (giữ code cũ hoạt động) ---------- */
export const getTagsForTask = (taskId) => getTagsForItem('task', taskId);
export const attachTagToTask = (taskId, tagId) => attachTag('task', taskId, tagId);
export const detachTagFromTask = (taskId, tagId) => detachTag('task', taskId, tagId);

/* ---------- Convenience wrappers cho NOTE ---------- */
export const getTagsForNote = (noteId) => getTagsForItem('note', noteId);
export const attachTagToNote = (noteId, tagId) => attachTag('note', noteId, tagId);
export const detachTagFromNote = (noteId, tagId) => detachTag('note', noteId, tagId);

/* ---------- Convenience wrappers cho FLASHCARD ---------- */
export const getTagsForFlashcard = (cardId) => getTagsForItem('flashcard', cardId);
export const attachTagToFlashcard = (cardId, tagId) => attachTag('flashcard', cardId, tagId);
export const detachTagFromFlashcard = (cardId, tagId) => detachTag('flashcard', cardId, tagId);

/* ---------- Convenience wrappers cho DECK ---------- */
export const getTagsForDeck = (deckId) => getTagsForItem('deck', deckId);
export const attachTagToDeck = (deckId, tagId) => attachTag('deck', deckId, tagId);
export const detachTagFromDeck = (deckId, tagId) => detachTag('deck', deckId, tagId);

/* ---------- Convenience wrappers cho EXAM ---------- */
export const getTagsForExam = (examId) => getTagsForItem('exam', examId);
export const attachTagToExam = (examId, tagId) => attachTag('exam', examId, tagId);
export const detachTagFromExam = (examId, tagId) => detachTag('exam', examId, tagId);