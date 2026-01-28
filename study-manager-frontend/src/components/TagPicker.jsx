// src/components/TagPicker.jsx
import { useEffect, useState } from 'react';
import { getTags as apiGetAll, getTagsForItem, attachTag, detachTag } from '../services/tagService';

export default function TagPicker({ open, onClose, itemType, itemId }) {
  const [allTags, setAllTags] = useState([]);
  const [current, setCurrent] = useState([]);

  useEffect(()=>{
    if (!open) return;
    (async ()=>{
      const [tAll, tCur] = await Promise.all([apiGetAll(), getTagsForItem(itemType, itemId)]);
      setAllTags(tAll?.data || []);
      setCurrent(tCur?.data || []);
    })();
  },[open, itemType, itemId]);

  async function toggle(t, checked) {
    if (checked) await attachTag(itemType, itemId, t.tag_id);
    else         await detachTag(itemType, itemId, t.tag_id);
    const tCur = await getTagsForItem(itemType, itemId);
    setCurrent(tCur?.data || []);
  }

  if (!open) return null;

  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.35)',display:'grid',placeItems:'center',zIndex:999}}
         onClick={onClose}>
      <div style={{background:'#fff',padding:16,borderRadius:8,minWidth:320,maxHeight:'70vh',overflow:'auto'}}
           onClick={e=>e.stopPropagation()}>
        <h3 style={{marginTop:0}}>Gắn nhãn</h3>
        {allTags.map(t=>{
          const checked = !!current.find(x=>x.tag_id===t.tag_id);
          return (
            <label key={t.tag_id} style={{display:'flex',alignItems:'center',gap:8,margin:'6px 0'}}>
              <input type="checkbox" checked={checked} onChange={e=>toggle(t, e.target.checked)} />
              <span style={{width:10,height:10,borderRadius:'50%',background:t.color_code||'#999'}}/>
              <span>{t.tag_name}</span>
            </label>
          );
        })}
        <div style={{textAlign:'right',marginTop:12}}>
          <button onClick={onClose}>Đóng</button>
        </div>
      </div>
    </div>
  );
}
