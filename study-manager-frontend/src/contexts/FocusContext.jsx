// src/contexts/FocusContext.jsx
import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { logSession } from '../services/focusService'; // Import service log của bạn

const FocusContext = createContext();

const DEFAULTS = {
  workMin: 25, shortMin: 5, longMin: 15,
  longEvery: 4, autoStartBreak: true, autoStartWork: true, sound: true,
};

const CFG_KEY = 'focus-timer-cfg-v1';
const LS_KEY = 'focus-timer-state-v1';

export const FocusProvider = ({ children }) => {
  // --- 1. Load Config & State ---
  const [cfg, setCfg] = useState(() => {
    try {
      const s = localStorage.getItem(CFG_KEY);
      return s ? { ...DEFAULTS, ...JSON.parse(s) } : DEFAULTS;
    } catch { return DEFAULTS; }
  });

  const [mode, setMode] = useState('work'); // work, short, long
  const [timeLeft, setTimeLeft] = useState(cfg.workMin * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [cycle, setCycle] = useState(0);
  
  // Refs để xử lý setInterval chính xác
  const timerRef = useRef(null);
  const startTimeRef = useRef(null); // Thời điểm bắt đầu phiên làm việc

  // --- 2. Persist Config ---
  useEffect(() => {
    localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
  }, [cfg]);

  // --- 3. Persist State (Load khi F5) ---
  useEffect(() => {
    const saved = localStorage.getItem(LS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      setMode(parsed.mode);
      setCycle(parsed.cycle || 0);
      
      // Nếu đang chạy dở mà F5 -> tính lại thời gian
      if (parsed.isRunning && parsed.targetTime) {
        const diff = Math.round((parsed.targetTime - Date.now()) / 1000);
        if (diff > 0) {
          setTimeLeft(diff);
          setIsRunning(true);
          startTimerInternal(parsed.targetTime);
        } else {
          setTimeLeft(0);
          setIsRunning(false);
          handleComplete(parsed.mode);
        }
      } else {
        setTimeLeft(parsed.timeLeft);
        setIsRunning(false);
      }
    }
  }, []);

  // Lưu trạng thái mỗi khi thay đổi quan trọng
  useEffect(() => {
    if (!isRunning) {
      localStorage.setItem(LS_KEY, JSON.stringify({ 
        mode, timeLeft, isRunning: false, cycle 
      }));
    }
  }, [mode, timeLeft, isRunning, cycle]);

  // --- 4. Logic Timer ---
  const getDuration = (m) => {
    if (m === 'work') return cfg.workMin * 60;
    if (m === 'short') return cfg.shortMin * 60;
    return cfg.longMin * 60;
  };

  const startTimerInternal = (targetTime) => {
    if (timerRef.current) clearInterval(timerRef.current);
    
    timerRef.current = setInterval(() => {
      const now = Date.now();
      const left = Math.max(0, Math.round((targetTime - now) / 1000));
      setTimeLeft(left);

      if (left <= 0) {
        clearInterval(timerRef.current);
        setIsRunning(false);
        handleComplete(mode); // Gọi hàm hoàn thành với mode HIỆN TẠI
      }
    }, 1000);
  };

  const startTimer = () => {
    if (isRunning) return;
    const target = Date.now() + timeLeft * 1000;
    setIsRunning(true);
    startTimeRef.current = new Date().toISOString(); // Lưu thời điểm bắt đầu
    startTimerInternal(target);
    
    // Lưu targetTime để nếu F5 hoặc tắt tab vẫn tính đúng
    localStorage.setItem(LS_KEY, JSON.stringify({ 
      mode, targetTime: target, isRunning: true, cycle 
    }));
  };

  const pauseTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsRunning(false);
    // State effect sẽ tự lưu lại timeLeft hiện tại
  };

  const resetTimer = () => {
    pauseTimer();
    setTimeLeft(getDuration(mode));
  };

  const skipTimer = () => {
    pauseTimer();
    handleComplete(mode, true); // true = skipped
  };

  const switchMode = (newMode) => {
    pauseTimer();
    setMode(newMode);
    setTimeLeft(getDuration(newMode));
  };

  // --- 5. Xử lý khi hết giờ ---
  const handleComplete = async (finishedMode, skipped = false) => {
    // Âm thanh
    if (cfg.sound && !skipped) {
      const audio = new Audio('https://actions.google.com/sounds/v1/alarms/beep_short.ogg');
      audio.play().catch(() => {});
    }

    // Log session nếu là Work
    if (finishedMode === 'work' && startTimeRef.current) {
        try {
            const endTime = new Date().toISOString();
            // Gọi API log session (chỉ log nếu chạy thật, ko phải skip quá nhanh)
            if (!skipped || (new Date(endTime) - new Date(startTimeRef.current) > 60000)) {
               await logSession({
                   start_time: startTimeRef.current,
                   end_time: endTime,
                   // Lưu ý: Context không biết task/subject đang chọn ở UI
                   // Nếu muốn log cả task, cần đưa selectedTask vào Context luôn
               });
            }
        } catch (e) { console.error("Log error", e); }
    }
    startTimeRef.current = null;

    // Chuyển Mode
    let nextMode = 'work';
    let newCycle = cycle;

    if (finishedMode === 'work') {
      newCycle = cycle + 1;
      setCycle(newCycle);
      if (cfg.longEvery > 0 && newCycle % cfg.longEvery === 0) {
        nextMode = 'long';
      } else {
        nextMode = 'short';
      }
    } else {
      nextMode = 'work';
    }

    setMode(nextMode);
    const nextDuration = getDuration(nextMode);
    setTimeLeft(nextDuration);

    // Auto Start logic
    const shouldAutoStart = (finishedMode === 'work') ? cfg.autoStartBreak : cfg.autoStartWork;
    if (shouldAutoStart && !skipped) {
        // Cần timeout nhỏ để state cập nhật xong
        setTimeout(() => {
            const target = Date.now() + nextDuration * 1000;
            setIsRunning(true);
            startTimeRef.current = new Date().toISOString();
            startTimerInternal(target);
             localStorage.setItem(LS_KEY, JSON.stringify({ 
                mode: nextMode, targetTime: target, isRunning: true, cycle: newCycle 
            }));
        }, 100);
    } else {
        setIsRunning(false);
    }
  };

  return (
    <FocusContext.Provider value={{
      cfg, setCfg,
      mode, switchMode,
      timeLeft, isRunning,
      startTimer, pauseTimer, resetTimer, skipTimer,
      cycle,
      totalDuration: getDuration(mode) // Để tính progress bar
    }}>
      {children}
    </FocusContext.Provider>
  );
};

export const useFocus = () => useContext(FocusContext);