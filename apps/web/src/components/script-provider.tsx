'use client';

import React, { createContext, useContext, useState } from 'react';

type Script = 'latn' | 'cyrl';

interface ScriptContextValue {
  script: Script;
  setScript: (script: Script) => void;
  toggleScript: () => void;
  t: (latnText: string, cyrlText: string) => string;
}

const ScriptContext = createContext<ScriptContextValue>({
  script: 'latn',
  setScript: () => {},
  toggleScript: () => {},
  t: (latnText) => latnText,
});

export function useScript() {
  return useContext(ScriptContext);
}

export function ScriptProvider({ children }: { children: React.ReactNode }) {
  const [script, setScriptState] = useState<Script>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('si-script') as Script | null;
      if (stored && (stored === 'latn' || stored === 'cyrl')) {
        return stored;
      }
    }
    return 'latn';
  });

  const setScript = (s: Script) => {
    setScriptState(s);
    if (typeof window !== 'undefined') {
      localStorage.setItem('si-script', s);
    }
  };

  const toggleScript = () => {
    const next = script === 'latn' ? 'cyrl' : 'latn';
    setScriptState(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('si-script', next);
    }
  };

  const t = (latnText: string, cyrlText: string) => {
    return script === 'cyrl' ? cyrlText : latnText;
  };

  return (
    <ScriptContext.Provider value={{ script, setScript, toggleScript, t }}>
      {children}
    </ScriptContext.Provider>
  );
}
