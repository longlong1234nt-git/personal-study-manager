import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';

const ColorModeCtx = createContext({ mode: 'light', toggle: () => {} });
export const useColorMode = () => useContext(ColorModeCtx);

export default function AppThemeProvider({ children }) {
  const [mode, setMode] = useState(localStorage.getItem('uiMode') || 'light');
  useEffect(() => localStorage.setItem('uiMode', mode), [mode]);

  const theme = useMemo(() => createTheme({
    palette: {
      mode,
      primary:   { main: '#2563eb' },   // xanh chủ đạo
      secondary: { main: '#10b981' },   // xanh lá cho “xong/tốt”
      warning:   { main: '#f59e0b' },   // vàng cho “cảnh báo”
    },
    shape: { borderRadius: 12 },
    typography: {
      fontFamily: '"Roboto", system-ui, -apple-system, Segoe UI, Arial, sans-serif',
    },
    components: {
      MuiButton: { styleOverrides: { root: { textTransform: 'none', borderRadius: 10 } } },
      MuiPaper:  { styleOverrides: { root: { borderRadius: 12 } } },
    }
  }), [mode]);

  const value = useMemo(() => ({ mode, toggle: () => setMode(m => m === 'light' ? 'dark' : 'light') }), [mode]);

  return (
    <ColorModeCtx.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ColorModeCtx.Provider>
  );
}
