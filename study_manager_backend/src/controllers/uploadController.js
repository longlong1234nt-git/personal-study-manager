// src/controllers/uploadController.js
const multer = require('multer');
const AdmZip = require('adm-zip');
const path = require('path');
const fs = require('fs');

// --- QUAN TRỌNG: PHẢI CÓ DÒNG NÀY ĐỂ SỬA LỖI ---
const Document = require('../models/Document'); 
// ----------------------------------------------

// 1. Cấu hình Storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/temp';
    if (!fs.existsSync(uploadDir)){
        fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Fix lỗi font tiếng Việt khi upload
    file.originalname = Buffer.from(file.originalname, 'latin1').toString('utf8');
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const fileFilter = (req, file, cb) => {
  // Chấp nhận zip và x-zip-compressed
  if (file.mimetype.includes('zip') || path.extname(file.originalname).toLowerCase() === '.zip') {
    cb(null, true);
  } else {
    cb(new Error('Chỉ chấp nhận file .zip!'), false);
  }
};

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB
}).single('file');

// 2. Hàm xử lý chính
exports.importZip = (req, res) => {
  upload(req, res, async (err) => {
    // Log lỗi Multer nếu có
    if (err) {
      console.error("Lỗi Multer:", err);
      return res.status(400).json({ message: err.message });
    }
    
    if (!req.file) {
      return res.status(400).json({ message: 'Vui lòng chọn file ZIP' });
    }

    try {
      console.log("📂 Bắt đầu xử lý file:", req.file.path);
      
      const { subject_id } = req.body; 
      const user_id = req.userData.userId; // Lấy từ Token

      const zipPath = req.file.path;
      const timestamp = Date.now();
      const extractFolder = `uploads/documents/${timestamp}`;
      
      if (!fs.existsSync(extractFolder)){
          fs.mkdirSync(extractFolder, { recursive: true });
      }

      // Giải nén
      const zip = new AdmZip(zipPath);
      zip.extractAllTo(extractFolder, true);
      
      // Xóa file zip gốc
      fs.unlinkSync(zipPath);

      const zipEntries = zip.getEntries();
      const savedDocs = [];

      console.log(`📦 Đã giải nén ${zipEntries.length} items. Đang lưu vào DB...`);

      for (const entry of zipEntries) {
        if (entry.isDirectory || entry.entryName.startsWith('__MACOSX')) continue;

        const fileName = Buffer.from(entry.name, 'latin1').toString('utf8'); // Fix font
        const relativePath = `/${extractFolder}/${entry.entryName}`;
        const ext = path.extname(fileName).replace('.', '');

        const newDoc = await Document.create({
          user_id,
          subject_id: subject_id ? parseInt(subject_id) : null,
          file_name: fileName,
          file_path: relativePath,
          file_type: ext
        });
        
        savedDocs.push(newDoc);
      }

      console.log("✅ Thành công!");

      // [MỚI] BẮN SOCKET THÔNG BÁO CHO CLIENT
      if (req.io) {
        req.io.to(`user_${user_id}`).emit('data_updated', {
          type: 'DOCUMENT',
          action: 'IMPORT',
          data: savedDocs // Gửi kèm danh sách file vừa lưu
        });
        console.log(`📡 Đã bắn socket update document cho user_${user_id}`);
      }
      // -----------------------------------------------------

      res.json({
        message: `Đã import thành công ${savedDocs.length} tài liệu!`,
        // Trả về full object thay vì chỉ map tên file
        documents: savedDocs 
      });

    } catch (error) {
      console.error("🔥 LỖI SERVER IMPORT:", error);
      res.status(500).json({ message: 'Lỗi xử lý file (Xem log server)', error: error.message });
    }
  });
};