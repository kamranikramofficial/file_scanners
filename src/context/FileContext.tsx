'use client';

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { FileAnalysisResult, FileContextState } from '../types';

const FileContext = createContext<FileContextState | null>(null);

export function FileProvider({ children }: { children: ReactNode }) {
  const [results, setResults] = useState<FileAnalysisResult[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentFile, setCurrentFileState] = useState<FileAnalysisResult | null>(null);

  const addResult = useCallback((result: FileAnalysisResult) => {
    setResults(prev => {
      const exists = prev.findIndex(r => r.id === result.id);
      if (exists >= 0) {
        const updated = [...prev];
        updated[exists] = result;
        return updated;
      }
      return [result, ...prev];
    });
  }, []);

  const setCurrentFile = useCallback((result: FileAnalysisResult | null) => {
    setCurrentFileState(result);
  }, []);

  const clearResults = useCallback(() => {
    setResults([]);
    setCurrentFileState(null);
  }, []);

  return (
    <FileContext.Provider value={{
      results,
      isAnalyzing,
      currentFile,
      addResult,
      setCurrentFile,
      clearResults,
    }}>
      {children}
    </FileContext.Provider>
  );
}

export function useFileContext(): FileContextState {
  const ctx = useContext(FileContext);
  if (!ctx) throw new Error('useFileContext must be used within FileProvider');
  return ctx;
}

// Export isAnalyzing setter separately for the analyzer hook
export function useAnalyzingState() {
  return useContext(FileContext);
}
