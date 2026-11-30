import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { recorderService } from '../services/recorderService';

const RecorderContext = createContext();

export const RecorderProvider = ({ children }) => {
  const [recordingState, setRecordingState] = useState({
    isRecording: false,
    isPaused: false,
    elapsed: 0,
  });
  const [showLibrary, setShowLibrary] = useState(false);
  const [showPlayback, setShowPlayback] = useState(false);
  const [selectedRecordingId, setSelectedRecordingId] = useState(null);
  const [recordings, setRecordings] = useState([]);

  useEffect(() => {
    let interval;
    if (recordingState.isRecording && !recordingState.isPaused) {
      interval = setInterval(() => {
        setRecordingState(prev => ({
          ...prev,
          elapsed: recorderService.getRecordingState().elapsed,
        }));
      }, 100);
    }
    return () => clearInterval(interval);
  }, [recordingState.isRecording, recordingState.isPaused]);

  const loadRecordings = useCallback(async () => {
    const allRecordings = await recorderService.getAllRecordings();
    setRecordings(allRecordings.reverse());
  }, []);

  const startRecording = useCallback(async (options) => {
    await recorderService.startRecording(options);
    setRecordingState({
      isRecording: true,
      isPaused: false,
      elapsed: 0,
    });
  }, []);

  const pauseRecording = useCallback(() => {
    recorderService.pauseRecording();
    setRecordingState(prev => ({ ...prev, isPaused: true }));
  }, []);

  const resumeRecording = useCallback(() => {
    recorderService.resumeRecording();
    setRecordingState(prev => ({ ...prev, isPaused: false }));
  }, []);

  const stopRecording = useCallback(async () => {
    const recording = await recorderService.stopRecording();
    setRecordingState({
      isRecording: false,
      isPaused: false,
      elapsed: 0,
    });
    await loadRecordings();
    return recording;
  }, [loadRecordings]);

  const openLibrary = useCallback(() => {
    loadRecordings();
    setShowLibrary(true);
  }, [loadRecordings]);

  const closeLibrary = useCallback(() => {
    setShowLibrary(false);
  }, []);

  const openPlayback = useCallback((recordingId) => {
    setSelectedRecordingId(recordingId);
    setShowPlayback(true);
    setShowLibrary(false);
  }, []);

  const closePlayback = useCallback(() => {
    setShowPlayback(false);
    setSelectedRecordingId(null);
  }, []);

  const formatTime = (ms) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const secs = seconds % 60;
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <RecorderContext.Provider value={{
      recordingState,
      startRecording,
      pauseRecording,
      resumeRecording,
      stopRecording,
      formatTime,
      showLibrary,
      openLibrary,
      closeLibrary,
      showPlayback,
      openPlayback,
      closePlayback,
      selectedRecordingId,
      recordings,
      loadRecordings,
    }}>
      {children}
    </RecorderContext.Provider>
  );
};

export const useRecorder = () => useContext(RecorderContext);