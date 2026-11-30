import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRecorder } from '../../contexts/RecorderContext';
import { recorderService } from '../../services/recorderService';
import { Replayer } from 'rrweb';
import './PlaybackStudio.css';

const PlaybackStudio = () => {
  const {
    showPlayback,
    closePlayback,
    selectedRecordingId,
    formatTime,
  } = useRecorder();
  
  const [recording, setRecording] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const videoRef = useRef(null);
  const replayerRef = useRef(null);
  const replayerContainerRef = useRef(null);

  const loadRecording = useCallback(async () => {
    if (!showPlayback || !selectedRecordingId) return;
    
    const rec = await recorderService.getRecording(selectedRecordingId);
    setRecording(rec);
    
    if (videoRef.current && rec.video) {
      const url = URL.createObjectURL(rec.video);
      videoRef.current.src = url;
    }

    if (replayerContainerRef.current && rec.rrwebEvents?.length > 0) {
      replayerRef.current = new Replayer(rec.rrwebEvents, {
        root: replayerContainerRef.current,
        speed: playbackSpeed,
      });
    }
  }, [showPlayback, selectedRecordingId, playbackSpeed]);

  useEffect(() => {
    loadRecording();
    return () => {
      if (replayerRef.current) {
        replayerRef.current.pause();
      }
    };
  }, [loadRecording]);

  const togglePlayPause = () => {
    if (!recording) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      if (replayerRef.current) replayerRef.current.play();
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      if (replayerRef.current) replayerRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (e) => {
    const time = parseFloat(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      if (replayerRef.current) replayerRef.current.goto(time * 1000);
      setCurrentTime(time);
    }
  };

  const handleSpeedChange = (speed) => {
    setPlaybackSpeed(speed);
    if (videoRef.current) videoRef.current.playbackRate = speed;
    if (replayerRef.current) replayerRef.current.setSpeed(speed);
  };

  const handleClose = () => {
    if (videoRef.current) videoRef.current.pause();
    if (replayerRef.current) replayerRef.current.pause();
    closePlayback();
    setRecording(null);
  };

  if (!showPlayback || !recording) return null;

  return (
    <div className="playback-studio-overlay">
      <div className="playback-studio-modal">
        <div className="playback-header">
          <h2>Playback Studio - {recording.title}</h2>
          <button className="close-btn" onClick={handleClose}>×</button>
        </div>
        
        <div className="playback-content">
          <div className="video-pane">
            <video 
              ref={videoRef} 
              onLoadedMetadata={() => setDuration(videoRef.current.duration)}
              onTimeUpdate={() => setCurrentTime(videoRef.current.currentTime)}
            />
          </div>
          
          {recording.rrwebEvents?.length > 0 && (
            <div className="replay-pane">
              <div ref={replayerContainerRef} className="replayer-container" />
            </div>
          )}
        </div>
        
        <div className="playback-controls">
          <button className="control-btn" onClick={togglePlayPause}>
            {isPlaying ? '⏸ Pause' : '▶ Play'}
          </button>
          
          <div className="timeline">
            <span className="time">{formatTime(currentTime)}</span>
            <input
              type="range"
              min="0"
              max={duration || 100}
              value={currentTime}
              onChange={handleSeek}
              className="timeline-slider"
            />
            <span className="time">{formatTime(duration)}</span>
          </div>
          
          <div className="speed-controls">
            {[0.5, 1, 1.5, 2].map(speed => (
              <button
                key={speed}
                className={`speed-btn ${playbackSpeed === speed ? 'active' : ''}`}
                onClick={() => handleSpeedChange(speed)}
              >
                {speed}x
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlaybackStudio;