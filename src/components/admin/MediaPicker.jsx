import React, { useEffect, useRef, useState } from 'react';

function formatDuration(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function readAudioDuration(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio(url);
    const done = (dur) => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(dur) ? Math.round(dur) : 0);
    };
    audio.addEventListener('loadedmetadata', () => done(audio.duration), { once: true });
    audio.addEventListener('error', () => done(0), { once: true });
  });
}

export function MediaPicker({
  type = 'image', // 'image' | 'audio'
  category = 'memories',
  activeUrl,
  mediaLibrary = [],
  uploadMedia,
  onSelect,
  onRemove,
  allowRemove = false,
}) {
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [playingUrl, setPlayingUrl] = useState('');
  const audioRef = useRef(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const togglePreview = (url) => {
    if (!url) return;
    if (playingUrl === url && audioRef.current) {
      audioRef.current.pause();
      setPlayingUrl('');
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const nextAudio = new Audio(url);
    audioRef.current = nextAudio;
    nextAudio.addEventListener('ended', () => setPlayingUrl(''), { once: true });
    nextAudio.play().catch(() => setPlayingUrl(''));
    setPlayingUrl(url);
  };

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0 || !uploadMedia) return;

    const isAudio = type === 'audio';
    setError('');
    setUploading(true);
    setProgress(0);

    try {
      for (const file of files) {
        if (isAudio && !file.type.startsWith('audio/')) {
          setError('Please select a valid audio file (MP3, WAV, M4A).');
          continue;
        }
        if (!isAudio && !file.type.startsWith('image/')) {
          setError('Please select a valid image file (JPEG, PNG, WebP).');
          continue;
        }
        if (file.size > (isAudio ? 25 : 15) * 1024 * 1024) {
          setError(`File exceeds ${isAudio ? 25 : 15}MB limit.`);
          continue;
        }

        const durationSec = isAudio ? await readAudioDuration(file) : 0;
        const entry = await uploadMedia(category, file, setProgress);
        if (files.length === 1) {
          onSelect?.(entry.url, { ...entry, durationSec });
        }
      }
    } catch (err) {
      setError(err?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const baseLibrary =
    category === 'voice-messages'
      ? [
          {
            id: 'bundled-voice-confession',
            url: '/voice_confession.wav',
            name: 'voice_confession.wav (Original)',
            type: 'audio/wav',
          },
          ...mediaLibrary.filter((m) => m.url !== '/voice_confession.wav'),
        ]
      : mediaLibrary;

  const filteredLibrary = baseLibrary.filter((m) =>
    type === 'audio' ? m.type?.startsWith('audio/') : m.type?.startsWith('image/')
  );

  return (
    <div className="space-y-3 border border-[#272727] bg-[#0a0a0a] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="cursor-pointer border border-[#f498b0]/60 px-3 py-1 text-[11px] uppercase text-[#f498b0] hover:bg-[#f498b0]/10">
          {uploading ? `Uploading ${progress}%` : `Upload ${type === 'audio' ? 'Audio' : 'Image'}`}
          <input
            type="file"
            accept={type === 'audio' ? 'audio/*' : 'image/*'}
            multiple={type === 'audio'}
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>

        {allowRemove && activeUrl && (
          <button
            type="button"
            onClick={onRemove}
            className="cursor-pointer border-0 bg-transparent text-[11px] text-white/55 hover:text-[#f498b0]"
          >
            Remove
          </button>
        )}
      </div>

      {error && <p className="m-0 text-[11px] text-[#f498b0]">{error}</p>}

      {activeUrl && (
        <div className="flex items-center justify-between border border-[#272727] px-2.5 py-1.5 text-[11px] text-white/80">
          <span className="truncate">Active: {activeUrl.split('/').pop()?.split('?')[0]}</span>
          {type === 'audio' && (
            <button
              type="button"
              onClick={() => togglePreview(activeUrl)}
              className="ml-2 shrink-0 cursor-pointer border-0 bg-transparent text-[#f498b0]"
            >
              {playingUrl === activeUrl ? 'Pause' : 'Play'}
            </button>
          )}
        </div>
      )}

      {filteredLibrary.length > 0 && (
        <div className="space-y-1.5">
          <p className="m-0 text-[10px] tracking-wider uppercase text-white/45">
            Previously Uploaded ({filteredLibrary.length})
          </p>
          {type === 'image' ? (
            <div className="grid grid-cols-4 gap-1.5">
              {filteredLibrary.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelect?.(item.url, item)}
                  className={`cursor-pointer overflow-hidden border p-0 ${
                    activeUrl === item.url ? 'border-[#f498b0]' : 'border-[#272727]'
                  }`}
                >
                  <img src={item.url} alt={item.name} className="h-12 w-full object-cover" />
                </button>
              ))}
            </div>
          ) : (
            <div className="max-h-36 space-y-1 overflow-y-auto">
              {filteredLibrary.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between border px-2 py-1 text-[11px] ${
                    activeUrl === item.url ? 'border-[#f498b0] text-[#f498b0]' : 'border-[#272727] text-white/75'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelect?.(item.url, item)}
                    className="truncate border-0 bg-transparent text-left text-inherit cursor-pointer"
                  >
                    {item.name} {item.durationSec ? `(${formatDuration(item.durationSec)})` : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePreview(item.url)}
                    className="ml-2 shrink-0 cursor-pointer border-0 bg-transparent text-[10px] uppercase text-[#f498b0]"
                  >
                    {playingUrl === item.url ? 'Pause' : 'Play'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
