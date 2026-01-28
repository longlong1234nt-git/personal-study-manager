const Document = require('../models/Document');
const fs = require('fs');
const path = require('path');

exports.getDocuments = async (req, res) => {
  try {
    const user_id = req.userData.userId;
    const docs = await Document.findAll({
      where: { user_id },
      order: [['created_at', 'DESC']]
    });
    res.json(docs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
// Xóa tài liệu
exports.deleteDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.userData.userId;

    // 1. Tìm tài liệu
    const doc = await Document.findOne({ where: { document_id: id, user_id } });
    
    if (!doc) {
      return res.status(404).json({ message: 'Không tìm thấy tài liệu' });
    }

    // 2. Xóa file vật lý
    const absolutePath = path.join(__dirname, '../../', doc.file_path); 
    if (fs.existsSync(absolutePath)) {
      fs.unlinkSync(absolutePath);
    }

    // 3. Xóa trong Database
    await doc.destroy();

    // --- [MỚI] BẮN SOCKET THÔNG BÁO XÓA ---
    if (req.io) {
      req.io.to(`user_${user_id}`).emit('data_updated', {
        type: 'DOCUMENT', // Frontend nghe thấy type này sẽ tự reload list
        action: 'DELETE',
        document_id: id
      });
      console.log(`📡 Đã bắn socket xóa document ${id} cho user_${user_id}`);
    }
    // ---------------------------------------

    res.json({ message: 'Đã xóa tài liệu thành công' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};