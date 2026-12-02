import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ThemeProvider, createTheme, CssBaseline, useMediaQuery } from '@mui/material';

export type ColorMode = 'light' | 'dark' | 'system';

const KEY = 'cims_theme_mode';

interface ColorModeContextType {
  mode: ColorMode;            // what the user picked
  resolved: 'light' | 'dark'; // what is actually shown
  setMode: (m: ColorMode) => void;
  cycleMode: () => void;      // light -> dark -> system
}

const ColorModeContext = createContext<ColorModeContextType>({
  mode: 'system',
  resolved: 'light',
  setMode: () => {},
  cycleMode: () => {},
});

export const useColorMode = () => useContext(ColorModeContext);

const readStored = (): ColorMode => {
  const v = localStorage.getItem(KEY);
  return v === 'light' || v === 'dark' || v === 'system' ? v : 'system';
};

export const ColorModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<ColorMode>(readStored);
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const resolved: 'light' | 'dark' = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;

  const setMode = (m: ColorMode) => {
    localStorage.setItem(KEY, m);
    setModeState(m);
  };
  const cycleMode = () => setMode(mode === 'light' ? 'dark' : mode === 'dark' ? 'system' : 'light');

  // Keep the browser's own widgets (scrollbars, date pickers) in the same mode
  useEffect(() => {
    document.documentElement.style.colorScheme = resolved;
  }, [resolved]);

  const theme = useMemo(() => {
    const dark = resolved === 'dark';
    return createTheme({
      palette: {
        mode: resolved,
        primary: { main: dark ? '#64a8f0' : '#1565c0' },
        secondary: { main: dark ? '#f48fb1' : '#c2185b' },
        background: dark
          ? { default: '#121417', paper: '#1c2026' }
          : { default: '#f4f6f8', paper: '#ffffff' },
      },
      shape: { borderRadius: 10 },
      typography: {
        fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
        h4: { fontWeight: 600 },
        h5: { fontWeight: 600 },
        h6: { fontWeight: 600 },
      },
      components: {
        MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
        MuiButton: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600 } } },
        MuiTableContainer: { styleOverrides: { root: { overflowX: 'auto' } } },
        MuiTableCell: {
          styleOverrides: {
            head: ({ theme: t }) => ({
              fontWeight: 600,
              whiteSpace: 'nowrap',
              backgroundColor: t.palette.mode === 'dark' ? '#232932' : '#eef2f6',
            }),
          },
        },
        MuiTableRow: {
          styleOverrides: {
            root: ({ theme: t }) => ({
              '&:not(.MuiTableRow-head):hover': { backgroundColor: t.palette.action.hover },
            }),
          },
        },
        MuiAppBar: { styleOverrides: { root: { backgroundImage: 'none' } } },
      },
    });
  }, [resolved]);

  return (
    <ColorModeContext.Provider value={{ mode, resolved, setMode, cycleMode }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ColorModeContext.Provider>
  );
};
