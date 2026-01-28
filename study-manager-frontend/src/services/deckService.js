// src/services/deckService.js
import apiClient from './apiClient';

// ---------- Decks ----------
export const listDecks = async () => {
  const { data } = await apiClient.get('/decks', { params: { _ts: Date.now() } });
  return Array.isArray(data) ? data : (data?.data ?? []);
};
export const getDecks = listDecks;

export const createDeck = (payload) => apiClient.post('/decks', payload);
export const deleteDeck = (deckId) => apiClient.delete(`/decks/${deckId}`);

export const getDeckById = async (deckId) => {
  const { data } = await apiClient.get(`/decks/${deckId}`, { params: { _ts: Date.now() } });
  return data;
};

// ---------- Cards in a deck ----------
export const listCardsInDeck = async (deckId) => {
  const { data } = await apiClient.get(`/decks/${deckId}/cards`, { params: { _ts: Date.now() } });
  return Array.isArray(data) ? data : (data?.data ?? []);
};

// Chuẩn hoá payload: cho phép front/back hoặc front_text/back_text
function normalizeCardPayload(payload) {
  if (!payload) return {};
  const out = { note: payload.note ?? null };
  if (typeof payload.front_text === 'string') out.front_text = payload.front_text;
  else if (typeof payload.front === 'string') out.front_text = payload.front;

  if (typeof payload.back_text === 'string') out.back_text = payload.back_text;
  else if (typeof payload.back === 'string') out.back_text = payload.back;

  return out;
}

export const createCard = (deckId, payload) =>
  apiClient.post(`/decks/${deckId}/cards`, normalizeCardPayload(payload));

export const updateCard = (deckId, cardId, payload) =>
  apiClient.put(`/decks/${deckId}/cards/${cardId}`, normalizeCardPayload(payload));

export const deleteCard = (deckId, cardId) =>
  apiClient.delete(`/decks/${deckId}/cards/${cardId}`);

// ---------- Review (SRS) ----------
export const listDueInDeck = async (deckId, limit = 20) => {
  const { data } = await apiClient.get(`/decks/${deckId}/review`, {
    params: { limit, _ts: Date.now() },
  });
  return Array.isArray(data) ? data : (data?.data ?? []);
};

// Khớp với route ở trên: POST /api/decks/cards/:cardId/review
export const reviewCard = (cardId, quality) =>
  apiClient.post(`/decks/cards/${cardId}/review`, { quality });
