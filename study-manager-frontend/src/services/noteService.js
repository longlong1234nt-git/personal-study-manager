// src/services/noteService.js
import apiClient from './apiClient';
export const createNoteForTask = (taskId, data) => apiClient.post(`/tasks/${taskId}/notes`, data);
export const getNotesForTask = (taskId) => apiClient.get(`/tasks/${taskId}/notes`);
