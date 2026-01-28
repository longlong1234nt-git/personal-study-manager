import React, { useState, useEffect } from 'react';
import { getTags, attachTagToTask } from '../services/tagService';

function TagManager({ taskId }) {
  const [tags, setTags] = useState([]);
  const [selectedTag, setSelectedTag] = useState('');

  useEffect(() => {
    const fetchTags = async () => {
      const res = await getTags();
      setTags(res.data);
      if (res.data.length > 0) {
        setSelectedTag(res.data[0].tag_id); // Chọn tag đầu tiên làm mặc định
      }
    };
    fetchTags();
  }, []);

  const handleAttachTag = async () => {
    if (!selectedTag) {
      alert('Vui lòng chọn một tag');
      return;
    }
    try {
      await attachTagToTask(taskId, selectedTag);
      alert('Gắn tag thành công!');
    } catch (error) {
      alert('Gắn tag thất bại.');
    }
  };

  return (
    <div>
      <h4>Gắn Tag</h4>
      <select value={selectedTag} onChange={(e) => setSelectedTag(e.target.value)}>
        {tags.map(tag => (
          <option key={tag.tag_id} value={tag.tag_id}>
            {tag.tag_name}
          </option>
        ))}
      </select>
      <button onClick={handleAttachTag}>Gắn</button>
    </div>
  );
}

export default TagManager;