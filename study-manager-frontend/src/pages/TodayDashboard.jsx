import React, { useEffect, useState } from 'react';
import { getTasks, deleteTask } from '../services/taskService';
import { Link } from 'react-router-dom';

// YYYY-MM-DD theo giờ local (không dùng toISOString để tránh lệch múi giờ)
function todayLocalISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Chuẩn hoá mọi kiểu response về mảng
function normalizeList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.tasks)) return data.tasks;
  return [];
}

// Định dạng due_date cho gọn
function fmtDue(s) {
  if (!s) return '—';
  return s.replace('T', ' ').slice(0, 16); // YYYY-MM-DD HH:mm
}

export default function TodayDashboard() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  async function fetchToday() {
    const today = todayLocalISO();
    setLoading(true);
    setErr('');
    try {
      // Ưu tiên gọi với from/to nếu backend hỗ trợ lọc server-side
      const res = await getTasks({ from: today, to: today, limit: 200 });
      const list = normalizeList(res?.data);
      // Nếu backend bỏ qua from/to (trả tất cả), lọc client-side
      const finalList = list.length && !list.every(t => (t?.due_date || '').slice(0,10) !== today)
        ? list.filter(t => (t?.due_date || '').slice(0,10) === today)
        : list.filter(t => (t?.due_date || '').slice(0,10) === today);
      setTasks(finalList);
    } catch (e) {
      // Fallback: gọi không tham số rồi lọc client-side
      try {
        const res2 = await getTasks();
        const all = normalizeList(res2?.data);
        const filtered = all.filter(t => (t?.due_date || '').slice(0,10) === today);
        setTasks(filtered);
      } catch (e2) {
        console.error('fetchToday error:', e2);
        setErr('Không tải được dữ liệu công việc.');
        setTasks([]);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchToday(); }, []);

  async function handleDelete(id) {
    if (!window.confirm('Xóa công việc này?')) return;
    try {
      await deleteTask(id);
      fetchToday();
    } catch {
      alert('Xóa công việc thất bại.');
    }
  }

  if (loading) return <div>Đang tải việc hôm nay…</div>;
  if (err) return (
    <div>
      <p style={{ color: 'crimson' }}>{err}</p>
      <button onClick={fetchToday}>Thử lại</button>
    </div>
  );

  return (
    <div>
      <h1>Việc cần làm HÔM NAY ({todayLocalISO()})</h1>

      <div style={{ marginBottom: 12 }}>
        <Link to="/tasks/new"><button>+ Tạo công việc</button></Link>{' '}
        <Link to="/dashboard" style={{ marginLeft: 8 }}><button>Xem tất cả</button></Link>{' '}
        <button onClick={fetchToday} style={{ marginLeft: 8 }}>↻ Làm mới</button>
      </div>

      <ul style={{ listStyle: 'none', padding: 0 }}>
        {tasks.length === 0 ? (
          <p>Hôm nay không có công việc đến hạn 🎉</p>
        ) : (
          tasks.map(t => (
            <li key={t.task_id} style={{ margin: '10px 0', padding: 10, border: '1px solid #ccc' }}>
              <Link to={`/tasks/${t.task_id}`} style={{ fontSize: '1.1em', textDecoration: 'none', fontWeight: 600 }}>
                {t.task_title}
              </Link>
              <div>Mô tả: {t.task_description || '—'}</div>
              <div>Hạn: {fmtDue(t.due_date)}</div>
              <div>Trạng thái: {t.is_completed ? '✅ Đã hoàn thành' : '⏳ Chưa hoàn thành'}</div>
              <button onClick={() => handleDelete(t.task_id)} style={{ color: 'red', marginTop: 6 }}>
                Xóa
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
