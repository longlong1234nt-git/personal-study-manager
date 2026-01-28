import apiClient from './apiClient';

// Cập nhật hàm này để nhận thêm subjectId
export const uploadZipFile = async (file, subjectId) => {
  const formData = new FormData();
  formData.append('file', file);
  
  // [MỚI] Gửi kèm ID môn học
  if (subjectId) {
    formData.append('subject_id', subjectId);
  }

  const response = await apiClient.post('/upload/zip', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};
export const deleteDocument = async (id) => {
  const response = await apiClient.delete(`/documents/${id}`);
  return response.data;
};
export const getDocuments = async () => {
  const response = await apiClient.get('/documents');
  return response.data;
};