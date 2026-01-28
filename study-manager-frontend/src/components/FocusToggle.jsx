import { useState } from 'react';
import { API } from '../api/client';

export default function FocusToggle({ taskId, subjectId }) {
  const [session, setSession] = useState(null);
  async function start() {
    const row = await API.post('/focus-sessions/start', { task_id: taskId, subject_id: subjectId });
    setSession(row);
  }
  async function stop() {
    await API.post('/focus-sessions/stop', { session_id: session.session_id });
    setSession(null);
  }
  return (
    <button onClick={session ? stop : start}>
      {session ? 'Kết thúc tập trung' : 'Bắt đầu tập trung'}
    </button>
  );
}
