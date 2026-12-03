import React, { useState } from 'react';
import { useRecorder } from '../../contexts/RecorderContext';
import { recorderService } from '../../services/recorderService';
import './RecordingLibrary.css';

const EXPORT_FORMATS = [
  { id: 'webm', label: 'WebM (Universal)', description: 'Best quality, small file size' },
  { id: 'mp4-youtube', label: 'YouTube MP4', description: '16:9 aspect ratio, optimized for YouTube' },
  { id: 'mp4-tiktok', label: 'TikTok MP4', description: '9:16 vertical format, optimized for TikTok' },
  { id: 'gif', label: 'GIF', description: 'Animated GIF for quick sharing' },
];

const RecordingLibrary = () => {
  const {
    showLibrary,
    closeLibrary,
    recordings,
    loadRecordings,
    openPlayback,
    formatTime,
  } = useRecorder();
  
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [showExportMenu, setShowExportMenu] = useState(null);

  if (!showLibrary) return null;

  const handleRename = async (id) => {
    await recorderService.updateRecordingTitle(id, editTitle);
    setEditingId(null);
    await loadRecordings();
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this recording?')) {
      await recorderService.deleteRecording(id);
      await loadRecordings();
    }
  };

  const handleExport = async (recordingId, format) => {
    await recorderService.exportRecording(recordingId, format);
    setShowExportMenu(null);
  };

  const startEdit = (recording) => {
    setEditingId(recording.id);
    setEditTitle(recording.title);
  };

  return (
    <div className="recording-library-overlay">
      <div className="recording-library-modal">
        <div className="library-header">
          <h2>📁 Recording Library</h2>
          <button className="close-library-btn" onClick={closeLibrary}>✕</button>
        </div>
        
        {recordings.length === 0 ? (
          <div className="no-recordings">
            <p>No recordings yet. Click the REC button to start recording!</p>
          </div>
        ) : (
          <div className="recordings-list">
            {recordings.map((recording) => (
              <div key={recording.id} className="recording-card">
                <div className="recording-info">
                  {editingId === recording.id ? (
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onBlur={() => handleRename(recording.id)}
                      onKeyDown={(e) => e.key === 'Enter' && handleRename(recording.id)}
                      autoFocus
                      className="recording-title-input"
                    />
                  ) : (
                    <h3 className="recording-title" onClick={() => startEdit(recording)}>
                      {recording.title}
                    </h3>
                  )}
                  <p className="recording-meta">
                    Duration: {formatTime(recording.duration)} | 
                    Created: {new Date(recording.createdAt).toLocaleString()}
                  </p>
                  {recording.resolution && (
                    <p className="recording-resolution">
                      📐 {recording.resolution.label || `${recording.resolution.width}x${recording.resolution.height}`}
                    </p>
                  )}
                </div>
                
                <div className="recording-actions">
                  <button className="rec-action-btn play" onClick={() => openPlayback(recording.id)}>
                    ▶ Play
                  </button>
                  
                  <div className="export-dropdown-container">
                    <button 
                      className="rec-action-btn export" 
                      onClick={() => setShowExportMenu(showExportMenu === recording.id ? null : recording.id)}
                    >
                      📤 Export ▼
                    </button>
                    
                    {showExportMenu === recording.id && (
                      <div className="export-dropdown">
                        {EXPORT_FORMATS.map((format) => (
                          <button
                            key={format.id}
                            className="export-option"
                            onClick={() => handleExport(recording.id, format.id)}
                          >
                            <div className="export-option-label">{format.label}</div>
                            <div className="export-option-desc">{format.description}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <button className="rec-action-btn delete" onClick={() => handleDelete(recording.id)}>
                    🗑 Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RecordingLibrary;