import React, { useState } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, Box, FormControl, InputLabel, Select, MenuItem,
  ToggleButton, ToggleButtonGroup, Typography, CircularProgress
} from '@mui/material';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getCalendarByRange } from '../services/calendarService';
import { getTasksList } from '../services/taskService';

// --- HÀM CHUYỂN ĐỔI TIẾNG VIỆT CÓ DẤU -> KHÔNG DẤU (ASCII) ---
function toASCII(str) {
  if (!str) return '';
  str = String(str);
  str = str.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, "a");
  str = str.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, "e");
  str = str.replace(/ì|í|ị|ỉ|ĩ/g, "i");
  str = str.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, "o");
  str = str.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, "u");
  str = str.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, "y");
  str = str.replace(/đ/g, "d");
  str = str.replace(/À|Á|Ạ|Ả|Ã|Â|Ầ|Ấ|Ậ|Ẩ|Ẫ|Ă|Ằ|Ắ|Ặ|Ẳ|Ẵ/g, "A");
  str = str.replace(/È|É|Ẹ|Ẻ|Ẽ|Ê|Ề|Ế|Ệ|Ể|Ễ/g, "E");
  str = str.replace(/Ì|Í|Ị|Ỉ|Ĩ/g, "I");
  str = str.replace(/Ò|Ó|Ọ|Ỏ|Õ|Ô|Ồ|Ố|Ộ|Ổ|Ỗ|Ơ|Ờ|Ớ|Ợ|Ở|Ỡ/g, "O");
  str = str.replace(/Ù|Ú|Ụ|Ủ|Ũ|Ư|Ừ|Ứ|Ự|Ử|Ữ/g, "U");
  str = str.replace(/Ỳ|Ý|Ỵ|Ỷ|Ỹ/g, "Y");
  str = str.replace(/Đ/g, "D");
  return str;
}
// -----------------------------------------------------------

export default function ExportCalendarModal({ open, onClose }) {
  const [mode, setMode] = useState('monthly');
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [loading, setLoading] = useState(false);

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handleExport = async () => {
    setLoading(true);
    try {
      // 1. Xử lý ngày tháng
      let fromDate, toDate, titleRaw;
      
      if (mode === 'monthly') {
        const start = new Date(year, month - 1, 1);
        const end = new Date(year, month, 0);
        fromDate = start.toISOString().slice(0, 10);
        toDate = end.toISOString().slice(0, 10);
        titleRaw = `Lich Hoc Tap - Thang ${month}/${year}`;
      } else {
        const start = new Date(year, month - 1, 1);
        const day = start.getDay();
        const diff = start.getDate() - day + (day === 0 ? -6 : 1); 
        const monday = new Date(start.setDate(diff));
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        
        fromDate = monday.toISOString().slice(0, 10);
        toDate = sunday.toISOString().slice(0, 10);
        titleRaw = `Lich Tuan (${fromDate} - ${toDate})`;
      }

      // 2. Gọi API
      const [calendarRes, taskRes] = await Promise.all([
        getCalendarByRange(fromDate, toDate),
        getTasksList()
      ]);

      const calendarEvents = Array.isArray(calendarRes) ? calendarRes : (calendarRes?.events || []);
      const allTasks = Array.isArray(taskRes) ? taskRes : (taskRes?.data || []);
      
      const tasksInRange = allTasks.filter(t => 
        t.due_date && t.due_date >= fromDate && t.due_date <= toDate
      );

      const rows = [];

      // Format dữ liệu cho bảng (CHUYỂN SANG ASCII HẾT)
      calendarEvents.forEach(ev => {
        const date = ev.start ? ev.start.slice(0, 10) : '';
        const time = ev.start && ev.start.includes('T') ? ev.start.slice(11, 16) : 'All day';
        
        // Chuyển đổi các trường text
        const type = ev.type === 'exam' ? 'Ky thi' : 'Lich hoc';
        const title = toASCII(ev.title || '');
        const room = toASCII(ev.room || '-');
        
        rows.push([date, time, type, title, room]);
      });

      tasksInRange.forEach(t => {
        const date = t.due_date.slice(0, 10);
        
        // Chuyển đổi các trường text
        const status = t.is_completed ? 'Da xong' : 'Chua xong';
        const title = toASCII(t.task_title || '');
        
        rows.push([date, '-', 'Cong viec', title, status]);
      });

      // Sắp xếp theo ngày
      rows.sort((a, b) => a[0].localeCompare(b[0]));

      // 3. Tạo PDF
      const doc = new jsPDF();

      // Header
      doc.setFontSize(18);
      doc.text(titleRaw, 14, 22);
      
      doc.setFontSize(11);
      doc.setTextColor(100);
      const timeStr = new Date().toLocaleString('en-GB'); // Dùng format ngày giờ quốc tế để tránh tiếng Việt
      doc.text(`Created at: ${timeStr}`, 14, 30);

      autoTable(doc, { 
        startY: 40,
        head: [['Ngay', 'Gio', 'Loai', 'Noi dung', 'Ghi chu / Phong']], 
        body: rows,
        theme: 'grid',
        headStyles: { fillColor: [59, 130, 246] },
        // Không cần set font custom nữa vì dùng ASCII mặc định
      });

      doc.save(`Calendar_${mode}_${year}_${month}.pdf`);
      onClose();

    } catch (error) {
      console.error("Export PDF error:", error);
      alert("Lỗi khi xuất PDF: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={!loading ? onClose : undefined} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 'bold' }}>Export as PDF</DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 1 }}>
          <ToggleButtonGroup
            color="primary"
            value={mode}
            exclusive
            onChange={(e, val) => val && setMode(val)}
            fullWidth
            sx={{ mb: 3 }}
            disabled={loading}
          >
            <ToggleButton value="monthly" sx={{ borderRadius: 2 }}>Monthly</ToggleButton>
            <ToggleButton value="weekly" sx={{ borderRadius: 2 }}>Weekly</ToggleButton>
          </ToggleButtonGroup>

          <Typography variant="subtitle2" gutterBottom>Year</Typography>
          <FormControl fullWidth size="small" sx={{ mb: 3 }}>
            <Select value={year} onChange={(e) => setYear(e.target.value)} disabled={loading}>
              {years.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
            </Select>
          </FormControl>

          <Typography variant="subtitle2" gutterBottom>Month</Typography>
          <FormControl fullWidth size="small" sx={{ mb: 1 }}>
            <Select value={month} onChange={(e) => setMonth(e.target.value)} disabled={loading}>
              {months.map((m, index) => (
                <MenuItem key={m} value={index + 1}>{m}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: 3 }}>
        <Button onClick={onClose} color="inherit" disabled={loading}>Cancel</Button>
        <Button 
          onClick={handleExport} 
          variant="contained" 
          disabled={loading}
          sx={{ px: 4, borderRadius: 2 }}
        >
          {loading ? 'Processing...' : 'Export'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}