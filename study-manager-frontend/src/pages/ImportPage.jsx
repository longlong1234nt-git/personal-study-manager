import React, { useState, useRef, useEffect } from 'react';
import { 
  Button, Box, Typography, Alert, CircularProgress, 
  List, ListItem, ListItemIcon, ListItemText, Divider, Paper, IconButton, Tooltip 
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import FolderIcon from '@mui/icons-material/Folder';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import DeleteIcon from '@mui/icons-material/Delete';
import DescriptionIcon from '@mui/icons-material/Description';
import DownloadIcon from '@mui/icons-material/Download';

// Import services
import { uploadZipFile, deleteDocument, getDocuments } from '../services/uploadService';

// Import socket (Đảm bảo đường dẫn này đúng với file socket của bạn)
// Nếu bạn export const socket = ... thì dùng { socket }
// Nếu export default socket thì bỏ dấu ngoặc nhọn
import { socket } from '../services/socketService'; 

// URL server (Sửa lại port nếu server bạn khác 3000)
const API_BASE_URL = 'http://localhost:3000'; 

export default function ZipUploadComponent() {
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [extractedFiles, setExtractedFiles] = useState([]);
  
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  
  const inputRef = useRef(null);

  // --- 1. ĐỊNH NGHĨA HÀM LẤY DỮ LIỆU ---
  const fetchDocuments = async () => {
    try {
        const docs = await getDocuments();
        setExtractedFiles(docs);
    } catch (error) {
        console.error("Lỗi tải danh sách file:", error);
    }
  };

  // --- 2. GỌI HÀM KHI VÀO TRANG & LẮNG NGHE SOCKET ---
  useEffect(() => {
    // Gọi lần đầu khi vào trang
    fetchDocuments();

    // Lắng nghe sự kiện từ Socket
    if (socket) {
        socket.on('data_updated', (data) => {
            // Nếu có ai đó vừa import tài liệu, hoặc xóa tài liệu
            if (data.type === 'DOCUMENT') {
                console.log("📡 Có thay đổi về tài liệu -> Tự động tải lại danh sách");
                fetchDocuments(); 
                
                // (Tùy chọn) Hiện thông báo nhỏ
                // setMsg({ type: 'success', text: 'Dữ liệu vừa được cập nhật từ thiết bị khác.' });
            }
        });
    }

    // Cleanup: Tắt lắng nghe khi thoát trang để tránh lỗi
    return () => {
        if (socket) {
            socket.off('data_updated');
        }
    };
  }, []);

  // --- CÁC HÀM XỬ LÝ KHÁC ---
  const handleDrag = (e) => { e.preventDefault(); e.stopPropagation(); if (e.type === "dragenter" || e.type === "dragover") setDragActive(true); else if (e.type === "dragleave") setDragActive(false); };
  const handleDrop = (e) => { e.preventDefault(); e.stopPropagation(); setDragActive(false); if (e.dataTransfer.files && e.dataTransfer.files[0]) validateAndSetFile(e.dataTransfer.files[0]); };
  const handleFileSelect = (e) => { if (e.target.files && e.target.files[0]) validateAndSetFile(e.target.files[0]); };
  
  const validateAndSetFile = (file) => { 
      setMsg({}); 
      if (!file.name.endsWith('.zip')) { 
          setMsg({ type: 'error', text: 'Chỉ hỗ trợ định dạng ZIP.' }); 
          return; 
      } 
      setSelectedFile(file); 
  };

  const handleCancel = () => { setSelectedFile(null); setMsg({}); if (inputRef.current) inputRef.current.value = ""; };

  // --- XỬ LÝ UPLOAD ---
  const handleUploadClick = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setMsg({});

    try {
      await uploadZipFile(selectedFile); 
      setMsg({ type: 'success', text: `Upload thành công!` });
      setSelectedFile(null);
      // Load lại luôn (dù socket cũng sẽ báo, nhưng gọi trực tiếp cho nhanh)
      fetchDocuments(); 
    } catch (error) {
      setMsg({ type: 'error', text: error.response?.data?.message || 'Lỗi xử lý file' });
    } finally {
      setLoading(false);
    }
  };

  // --- XỬ LÝ TẢI FILE ---
  const handleDownload = (filePath) => {
    const fullUrl = `${API_BASE_URL}${filePath}`;
    window.open(fullUrl, '_blank');
  };

  // --- XỬ LÝ XÓA FILE ---
  const handleDeleteItem = async (docId) => {
    if(!window.confirm("Bạn có chắc muốn xóa file này?")) return;
    try {
        await deleteDocument(docId);
        // Cập nhật UI tạm thời (Socket sẽ cập nhật lại lần nữa cho chắc)
        setExtractedFiles(prev => prev.filter(d => d.document_id !== docId));
        setMsg({ type: 'success', text: 'Đã xóa file.' });
    } catch (error) {
        alert("Lỗi xóa file: " + (error.response?.data?.message || error.message));
    }
  };
  

  return (
    <Box sx={{ maxWidth: 600, mx: 'auto', p: 2 }}>
      
      {/* DROP ZONE */}
      <Box 
        onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
        onClick={() => !selectedFile && inputRef.current.click()}
        sx={{ 
          p: 5, textAlign: 'center', borderRadius: 6, border: '2px dashed', 
          borderColor: dragActive ? 'primary.main' : '#2196f3', 
          bgcolor: dragActive ? 'rgba(33, 150, 243, 0.08)' : 'transparent', 
          transition: 'all 0.2s ease', cursor: 'pointer', position: 'relative' 
        }}
      >
        <Box sx={{ bgcolor: '#e3f2fd', width: 70, height: 70, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 2 }}>
            <CloudUploadIcon sx={{ fontSize: 35, color: '#2196f3' }} />
        </Box>
        <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ color: '#000' }}>Kéo thả file vào đây để bắt đầu upload</Typography>
        <Divider sx={{ my: 2, color: 'text.secondary', fontSize: 14 }}>HOẶC</Divider>
        <Button variant="outlined" onClick={(e) => { e.stopPropagation(); inputRef.current.click(); }} sx={{ textTransform: 'none', px: 4, py: 1, borderRadius: 50, borderColor: '#2196f3', color: '#2196f3', '&:hover': { borderColor: '#1976d2', bgcolor: 'rgba(33, 150, 243, 0.04)' } }}>Chọn file từ máy</Button>
        <input ref={inputRef} type="file" hidden accept=".zip" onChange={handleFileSelect} />
      </Box>

      <Typography variant="body2" color="text.secondary" sx={{ mt: 2, mb: 3 }}>Chỉ hỗ trợ định dạng ZIP.</Typography>

      {/* SELECTED FILE UI */}
      {selectedFile && (
        <Paper elevation={0} sx={{ p: 2, mb: 3, display: 'flex', alignItems: 'center', bgcolor: '#f5f5f5', border: '1px solid #e0e0e0', borderRadius: 3 }}>
            <DescriptionIcon fontSize="large" sx={{ mr: 2, color: '#2196f3' }} />
            <Box sx={{ flexGrow: 1 }}>
                <Typography variant="subtitle2" fontWeight="bold" sx={{ color: '#333' }}>{selectedFile.name}</Typography>
                <Typography variant="caption" color="text.secondary">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</Typography>
            </Box>
            <IconButton onClick={() => setSelectedFile(null)} size="small"><DeleteIcon sx={{ color: '#d32f2f' }} /></IconButton>
        </Paper>
      )}

      {msg.text && <Alert severity={msg.type} sx={{ mb: 3, borderRadius: 2 }}>{msg.text}</Alert>}

      <Box display="flex" flexDirection="column" gap={2} mt={2}>
        <Button variant="contained" fullWidth size="large" disabled={!selectedFile || loading} onClick={handleUploadClick} sx={{ bgcolor: '#2196f3', color: '#fff', fontWeight: 'bold', textTransform: 'none', borderRadius: 2, boxShadow: 'none', py: 1.5, '&:hover': { bgcolor: '#1976d2', boxShadow: 'none' }, '&:disabled': { bgcolor: '#e0e0e0', color: '#9e9e9e' } }}>{loading ? <CircularProgress size={24} color="inherit" /> : 'Upload'}</Button>
        <Button variant="outlined" fullWidth size="large" onClick={handleCancel} sx={{ borderColor: '#2196f3', color: '#2196f3', fontWeight: 'bold', textTransform: 'none', borderRadius: 50, py: 1.2, '&:hover': { borderColor: '#1976d2', bgcolor: 'transparent' } }}>Cancel</Button>
      </Box>

      {/* LIST FILES */}
      {extractedFiles.length > 0 && (
        <Box mt={5} textAlign="left">
          <Typography variant="h6" fontWeight="bold" gutterBottom>
            Tài liệu đã lưu trữ ({extractedFiles.length}):
          </Typography>
          <Paper variant="outlined" sx={{ maxHeight: 400, overflow: 'auto', borderRadius: 2 }}>
            <List dense>
              {extractedFiles.map((doc, index) => (
                <React.Fragment key={doc.document_id || index}>
                    <ListItem
                        secondaryAction={
                            <Box>
                                <Tooltip title="Tải xuống">
                                    <IconButton edge="end" onClick={() => handleDownload(doc.file_path)} sx={{ mr: 1, color: '#2e7d32' }}>
                                        <DownloadIcon />
                                    </IconButton>
                                </Tooltip>
                                <Tooltip title="Xóa vĩnh viễn">
                                    <IconButton edge="end" onClick={() => handleDeleteItem(doc.document_id)} color="error">
                                        <DeleteIcon />
                                    </IconButton>
                                </Tooltip>
                            </Box>
                        }
                    >
                        <ListItemIcon>
                            {doc.file_name && doc.file_name.indexOf('.') === -1 ? <FolderIcon color="warning" /> : <InsertDriveFileIcon color="action" />}
                        </ListItemIcon>
                        <ListItemText 
                            primary={doc.file_name} 
                            primaryTypographyProps={{ fontWeight: 500 }}
                            secondary={doc.created_at ? new Date(doc.created_at).toLocaleString('vi-VN') : ''}
                        />
                    </ListItem>
                    <Divider component="li" />
                </React.Fragment>
              ))}
            </List>
          </Paper>
        </Box>
      )}
    </Box>
  );
}