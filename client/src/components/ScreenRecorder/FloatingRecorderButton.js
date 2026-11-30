import React, { useState } from 'react';
import { useRecorder } from '../../contexts/RecorderContext';
import { RESOLUTION_PRESETS } from '../../services/recorderService';
import './FloatingRecorderButton.css';

const FloatingRecorderButton = () => {
  const {
    recordingState,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    formatTime,
    openLibrary,
  } = useRecorder();
  
  const [showConsent, setShowConsent] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedResolution, setSelectedResolution] = useState('YOUTUBE_1080p');
  const [showResolutionMenu, setShowResolutionMenu] = useState(false);

  const handleStartClick = () => {
    setShowConsent(true);
  };

  const handleConsent = async () => {
    setShowConsent(false);
    await startRecording({ 
      audio: true,
      resolution: selectedResolution 
    });
    setShowResolutionMenu(false);
  };

  const handleDenyConsent = () => {
    setShowConsent(false);
  };

  return (
    <>
      {showConsent && (
        <div className="recorder-consent-overlay">
          <div className="recorder-consent-modal">
            <h3>🎙️ Start Screen Recording?</h3>
            <p>This will record your browser tab, including:</p>
            <ul>
              <li>Screen video and audio</li>
              <li>Clicks, cursor movements, and scrolling</li>
              <li>Typing (passwords are automatically masked)</li>
              <li>Page navigation and DOM changes</li>
            </ul>
            <p className="consent-warning">All recordings are stored locally on your device only.</p>
            <div className="consent-buttons">
              <button onClick={handleDenyConsent} className="consent-btn cancel">Cancel</button>
              <button onClick={handleConsent} className="consent-btn confirm">Start Recording</button>
            </div>
          </div>
        </div>
      )}

      <div className={`floating-recorder-container ${isExpanded ? 'expanded' : ''}`}>
        {!recordingState.isRecording ? (
          <>
            <button
              className="rec-main-btn rec-idle"
              onClick={() => setIsExpanded(!isExpanded)}
              title="Screen Recorder"
            >
              ⏺
            </button>
            
            {isExpanded && (
              <div className="rec-actions">
                <div className="resolution-selector">
                  <button 
                    className="resolution-btn" 
                    onClick={() => setShowResolutionMenu(!showResolutionMenu)}
                    title="Select Resolution"
                  >
                    {RESOLUTION_PRESETS[selectedResolution]?.label.split(' ')[0]}
                  </button>
                  
                  {showResolutionMenu && (
                    <div className="resolution-dropdown">
                      {Object.entries(RESOLUTION_PRESETS).map(([key, preset]) => (
                        <button
                          key={key}
                          className={`resolution-option ${selectedResolution === key ? 'active' : ''}`}
                          onClick={() => {
                            setSelectedResolution(key);
                            setShowResolutionMenu(false);
                          }}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                
                <button className="rec-action-btn rec-start" onClick={handleStartClick} title="Start Recording">
                  Record
                </button>
                <button className="rec-action-btn rec-library" onClick={openLibrary} title="Recording Library">
                  📁
                </button>
                <button className="rec-action-btn rec-collapse" onClick={() => setIsExpanded(false)} title="Collapse">
                  ✕
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="recording-controls">
            <div className={`rec-indicator ${recordingState.isPaused ? 'paused' : ''}`}>
              {recordingState.isPaused ? '⏸' : '🔴'}
              <span className="rec-timer">{formatTime(recordingState.elapsed)}</span>
            </div>
            
            <div className="rec-buttons">
              {recordingState.isPaused ? (
                <button className="rec-btn rec-resume" onClick={resumeRecording} title="Resume">
                  ▶
                </button>
              ) : (
                <button className="rec-btn rec-pause" onClick={pauseRecording} title="Pause">
                  ⏸
                </button>
              )}
              <button className="rec-btn rec-stop" onClick={stopRecording} title="Stop">
                ⏹
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default FloatingRecorderButton;