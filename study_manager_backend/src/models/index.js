// src/models/index.js
// Gom model + gán quan hệ tập trung (tránh vòng lặp require)

const Deck      = require('./Deck');
const Flashcard = require('./Flashcard');

const Subject   = require('./Subject');
const Exam      = require('./Exam');

const Task      = require('./Task');

const Tag       = require('./Tag');
const ItemTag   = require('./ItemTag');
const User      = require('./User');
// ================= Associations =================

// Deck ↔ Flashcard (dùng trong flashcardController & tagController)
Deck.hasMany(Flashcard,  { foreignKey: 'deck_id' });
Flashcard.belongsTo(Deck, { foreignKey: 'deck_id' });
// (không đặt alias để include({ model: Deck }) dùng được ngay)

// Subject ↔ Exam (phục vụ calendarController include subject)
Subject.hasMany(Exam, { foreignKey: 'subject_id', as: 'exams' });
Exam.belongsTo(Subject, { foreignKey: 'subject_id', as: 'subject' });
// LƯU Ý: alias 'subject' phải khớp với include:
// include: [{ model: Subject, as: 'subject', attributes: [...] }]

// (Task, Tag, ItemTag hiện chưa cần quan hệ Sequelize trực tiếp
//  vì ItemTag là bảng link "đa hình" (item_type, item_id). Bạn đã xử lý
//  bằng truy vấn thẳng trong tagController.)

// ================ Exports =======================
module.exports = {
  Deck,
  Flashcard,
  Subject,
  Exam,
  Task,
  Tag,
  ItemTag,
  User,
};
