// src/components/TagChips.jsx
export default function TagChips({ tags=[], onRemove }) {
  if (!tags.length) return null;
  return (
    <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
      {tags.map(t=>(
        <span key={t.tag_id}
          title={t.tag_name}
          style={{
            border:'1px solid #eee',
            borderLeft:`6px solid ${t.color_code||'#999'}`,
            padding:'2px 8px',
            borderRadius:999,
            fontSize:12,
            display:'inline-flex',
            alignItems:'center',
            gap:6
          }}>
          <span>{t.tag_name}</span>
          {onRemove && (
            <button
              onClick={()=>onRemove(t)}
              style={{border:'none',background:'transparent',cursor:'pointer',color:'#b91c1c'}}
              title="Tháo tag"
            >×</button>
          )}
        </span>
      ))}
    </div>
  );
}
