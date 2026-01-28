import apiClient from './apiClient';

// Lấy tất cả thẻ trong một bộ thẻ
export const getFlashcardsInDeck = (deckId) => apiClient.get(`/decks/${deckId}/flashcards`);

// Tạo một thẻ mới trong một bộ thẻ
export const createFlashcardInDeck = (deckId, flashcardData) => apiClient.post(`/decks/${deckId}/flashcards`, flashcardData);

// Cập nhật một thẻ theo ID
export const updateFlashcard = (deckId, cardId, flashcardData) => apiClient.put(`/decks/${deckId}/flashcards/${cardId}`, flashcardData);

// Xóa một thẻ theo ID
export const deleteFlashcard = (deckId, cardId) => apiClient.delete(`/decks/${deckId}/flashcards/${cardId}`);