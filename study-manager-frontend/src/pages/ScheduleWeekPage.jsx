import { useEffect, useState } from 'react';
import { getWeekSchedule } from '../services/scheduleService';
import dayjs from 'dayjs';

export default function ScheduleWeekPage() {
  const [start, setStart] = useState(dayjs().startOf('week').add(1, 'day').format('YYYY-MM-DD')); // Thứ 2 tuần hiện tại
  const [data, setData] = useState(null);

  useEffect(() => {
    (async () => {
      const res = await getWeekSchedule(start);
      setData(res.data);
    })();
  }, [start]);

  return (
    <div>
      <h1>TKB tuần</h1>
      <button onClick={() => setStart(dayjs(start).subtract(7, 'day').format('YYYY-MM-DD'))}>⟵ Tuần trước</button>
      <button onClick={() => setStart(dayjs(start).add(7, 'day').format('YYYY-MM-DD'))}>Tuần sau ⟶</button>
      <pre>{JSON.stringify(data, null, 2)}</pre>
    </div>
  );
}
