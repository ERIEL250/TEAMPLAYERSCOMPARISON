import { openDB } from 'idb';
import { record } from 'rrweb';

const DB_NAME = 'ScreenRecorderDB';
const DB_VERSION = 1;
const STORE_NAME = 'recordings';

export const RESOLUTION_PRESETS = {
  YOUTUBE_1080p: { label: 'YouTube 1080p (1920x1080)', width: 1920, height: 1080, aspectRatio: '16:9' },
  YOUTUBE_720p: { label: 'YouTube 720p (1280x720)', width: 1280, height: 720, aspectRatio: '16:9' },
  YOUTUBE_4K: { label: 'YouTube 4K (3840x2160)', width: 3840, height: 2160, aspectRatio: '16:9' },
  TIKTOK_1080p: { label: 'TikTok 1080p (1080x1920)', width: 1080, height: 1920, aspectRatio: '9:16' },
  TIKTOK_720p: { label: 'TikTok 720p (720x1280)', width: 720, height: 1280, aspectRatio: '9:16' },
  INSTAGRAM_REELS: { label: 'Instagram Reels (1080x1920)', width: 1080, height: 1920, aspectRatio: '9:16' },
  CUSTOM: { label: 'Custom Resolution', width: null, height: null, aspectRatio: 'custom' },
};

class RecorderService {
  constructor() {
    this.db = null;
    this.mediaRecorder = null;
    this.mediaStream = null;
    this.rrwebStopFn = null;
    this.videoChunks = [];
    this.rrwebEvents = [];
    this.startTime = null;
    this.isRecording = false;
    this.isPaused = false;
    this.pauseTime = null;
    this.totalPausedDuration = 0;
    this.currentResolution = null;
  }

  async initDB() {
    if (this.db) return this.db;
    
    this.db = await openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
          store.createIndex('createdAt', 'createdAt');
          store.createIndex('title', 'title');
        }
      },
    });
    
    return this.db;
  }

  getSupportedMimeType() {
    const types = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4',
    ];
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) return type;
    }
    return 'video/webm';
  }

  async startRecording(options = {}) {
    if (this.isRecording) throw new Error('Already recording');

    const { audio = true, resolution = null, customWidth, customHeight } = options;

    this.videoChunks = [];
    this.rrwebEvents = [];
    this.totalPausedDuration = 0;
    this.startTime = Date.now();
    this.isPaused = false;

    let videoConstraints = {};
    if (resolution && RESOLUTION_PRESETS[resolution]) {
      const preset = RESOLUTION_PRESETS[resolution];
      this.currentResolution = preset;
      if (preset.width && preset.height) {
        videoConstraints = {
          width: { ideal: preset.width },
          height: { ideal: preset.height },
        };
      } else if (customWidth && customHeight) {
        videoConstraints = {
          width: { ideal: customWidth },
          height: { ideal: customHeight },
        };
        this.currentResolution = { width: customWidth, height: customHeight };
      }
    }

    this.mediaStream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        cursor: 'always',
        ...videoConstraints,
      },
      audio: audio ? true : false,
    });

    const mimeType = this.getSupportedMimeType();
    this.mediaRecorder = new MediaRecorder(this.mediaStream, { mimeType });

    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        this.videoChunks.push(event.data);
      }
    };

    this.mediaRecorder.start(100);

    this.rrwebStopFn = record({
      emit: (event) => {
        if (this.isRecording && !this.isPaused) {
          this.rrwebEvents.push({
            ...event,
            timestamp: Date.now() - this.startTime - this.totalPausedDuration,
          });
        }
      },
      maskAllInputs: true,
      maskInputOptions: {
        password: true,
      },
    });

    this.isRecording = true;
    return this.startTime;
  }

  pauseRecording() {
    if (!this.isRecording || this.isPaused) return;
    
    this.isPaused = true;
    this.pauseTime = Date.now();
    this.mediaRecorder.pause();
  }

  resumeRecording() {
    if (!this.isRecording || !this.isPaused) return;
    
    this.totalPausedDuration += Date.now() - this.pauseTime;
    this.isPaused = false;
    this.mediaRecorder.resume();
  }

  async stopRecording() {
    if (!this.isRecording) return null;

    return new Promise((resolve) => {
      this.mediaRecorder.onstop = async () => {
        const videoBlob = new Blob(this.videoChunks, { type: this.getSupportedMimeType() });
        const duration = Date.now() - this.startTime - this.totalPausedDuration;

        const recording = {
          title: `Recording ${new Date().toLocaleString()}`,
          createdAt: new Date().toISOString(),
          duration,
          video: videoBlob,
          rrwebEvents: [...this.rrwebEvents],
          resolution: this.currentResolution,
        };

        const db = await this.initDB();
        const id = await db.add(STORE_NAME, recording);
        recording.id = id;

        this.videoChunks = [];
        this.rrwebEvents = [];
        this.mediaStream.getTracks().forEach(track => track.stop());
        this.mediaStream = null;
        this.mediaRecorder = null;
        this.rrwebStopFn = null;
        this.isRecording = false;
        this.isPaused = false;
        this.currentResolution = null;

        resolve(recording);
      };

      if (this.rrwebStopFn) this.rrwebStopFn();
      this.mediaRecorder.stop();
    });
  }

  async getAllRecordings() {
    const db = await this.initDB();
    return db.getAll(STORE_NAME);
  }

  async getRecording(id) {
    const db = await this.initDB();
    return db.get(STORE_NAME, id);
  }

  async deleteRecording(id) {
    const db = await this.initDB();
    return db.delete(STORE_NAME, id);
  }

  async updateRecordingTitle(id, newTitle) {
    const db = await this.initDB();
    const recording = await db.get(STORE_NAME, id);
    if (recording) {
      recording.title = newTitle;
      await db.put(STORE_NAME, recording);
    }
  }

  async exportRecording(recordingId, format = 'webm') {
    const recording = await this.getRecording(recordingId);
    if (!recording) throw new Error('Recording not found');

    let fileExtension = 'webm';
    let formatSuffix = '';
    
    switch(format) {
      case 'mp4-youtube':
        fileExtension = 'mp4';
        formatSuffix = '_YouTube';
        break;
      case 'mp4-tiktok':
        fileExtension = 'mp4';
        formatSuffix = '_TikTok';
        break;
      case 'gif':
        fileExtension = 'gif';
        break;
      default:
        fileExtension = 'webm';
    }

    const url = URL.createObjectURL(recording.video);
    const a = document.createElement('a');
    a.href = url;
    
    const sanitizedTitle = recording.title.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_-]/g, '');
    const dateStr = new Date().toISOString().split('T')[0];
    
    a.download = `${sanitizedTitle}${formatSuffix}_${dateStr}.${fileExtension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    return true;
  }

  getRecordingState() {
    return {
      isRecording: this.isRecording,
      isPaused: this.isPaused,
      elapsed: this.isRecording ? Date.now() - this.startTime - this.totalPausedDuration : 0,
    };
  }
}

export const recorderService = new RecorderService();