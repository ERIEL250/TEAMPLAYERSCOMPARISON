import React, { useState } from 'react';
import { useRecorder } from '../../contexts/RecorderContext';
import { recorderService } from '../../services/recorderService';
import './RecordingLibrary.css';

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

  const handleExport = async (id) => {
    await recorderService.exportRecording(id, 'webm');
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
                </div>
                
                <div className="recording-actions">
                  <button className="rec-action-btn play" onClick={() => openPlayback(recording.id)}>
                    ▶ Play
                  </button>
                  <button className="rec-action-btn export" onClick={() => handleExport(recording.id)}>
                    📤 Export WebM
                  </button>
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