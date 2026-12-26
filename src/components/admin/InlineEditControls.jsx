import React, { useEffect, useState } from 'react';
import { MediaPicker } from './MediaPicker';

export function EditableText({
  value,
  onChange,
  editMode,
  multiline = false,
  className = '',
  style,
  as: Tag = 'span',
  placeholder = 'Click to edit...',
}) {
  const [editing, setEditing] = useState(false);
  const [localVal, setLocalVal] = useState(value || '');

  useEffect(() => {
    setLocalVal(value || '');
  }, [value]);

  if (!editMode) {
    return (
      <Tag className={className} style={style}>
        {value}
      </Tag>
    );
  }

  if (editing) {
    const commit = () => {
      setEditing(false);
      if (localVal !== (value || '')) {
        onChange?.(localVal);
      }
    };
    const cancel = () => {
      setLocalVal(value || '');
      setEditing(false);
    };

    if (multiline) {
      return (
        <textarea
          autoFocus
          rows={3}
          value={localVal}
          onChange={(e) => setLocalVal(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Escape') cancel();
          }}
          onClick={(e) => e.stopPropagation()}
          className={`w-full resize-y border border-[#f498b0] bg-black/80 px-2 py-1 text-inherit focus:outline-none ${className}`}
          style={style}
        />
      );
    }

    return (
      <input
        autoFocus
        type="text"
        value={localVal}
        onChange={(e) => setLocalVal(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') cancel();
        }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full border border-[#f498b0] bg-black/80 px-2 py-0.5 text-inherit focus:outline-none ${className}`}
        style={style}
      />
    );
  }

  return (
    <Tag
      onClick={(e) => {
        e.stopPropagation();
        setEditing(true);
      }}
      className={`${className} cursor-text hover:outline hover:outline-1 hover:outline-[#f498b0]/75`}
      style={style}
      title="Click to edit"
    >
      {value || <span className="opacity-40 italic">{placeholder}</span>}
    </Tag>
  );
}

export function EditableImage({
  src,
  alt = '',
  editMode,
  category = 'memories',
  mediaLibrary = [],
  uploadMedia,
  onSelect,
  onRemove,
  allowRemove = false,
  className = '',
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div
        onClick={(e) => {
          if (!editMode) return;
          e.stopPropagation();
          setOpen(true);
        }}
        className={`relative ${editMode ? 'cursor-pointer hover:outline hover:outline-1 hover:outline-[#f498b0]' : ''}`}
      >
        {src ? (
          <img src={src} alt={alt} className={className} />
        ) : editMode ? (
          <div className="flex h-40 w-full items-center justify-center border border-dashed border-[#f498b0]/50 text-xs text-[#f498b0]">
            Click to upload or select image
          </div>
        ) : null}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md border border-[#272727] bg-[#101010] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs tracking-wider uppercase text-[#f498b0]">Select Photograph</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="cursor-pointer border-0 bg-transparent text-xs text-white/60 hover:text-white"
              >
                Close
              </button>
            </div>
            <MediaPicker
              type="image"
              category={category}
              activeUrl={src}
              mediaLibrary={mediaLibrary}
              uploadMedia={uploadMedia}
              allowRemove={allowRemove}
              onRemove={() => {
                onRemove?.();
                setOpen(false);
              }}
              onSelect={(url) => {
                onSelect?.(url);
                setOpen(false);
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}

export function CollectionItemBar({ onUp, onDown, onDuplicate, onRemove }) {
  return (
    <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-white/60">
      {onUp && (
        <button type="button" onClick={onUp} className="cursor-pointer border-0 bg-transparent p-0 hover:text-white">
          Up
        </button>
      )}
      {onDown && (
        <button type="button" onClick={onDown} className="cursor-pointer border-0 bg-transparent p-0 hover:text-white">
          Down
        </button>
      )}
      {onDuplicate && (
        <button type="button" onClick={onDuplicate} className="cursor-pointer border-0 bg-transparent p-0 hover:text-white">
          Duplicate
        </button>
      )}
      {onRemove && (
        <button
          type="button"
          onClick={() => {
            if (window.confirm('Remove this item?')) onRemove();
          }}
          className="cursor-pointer border-0 bg-transparent p-0 text-[#f498b0]/80 hover:text-[#f498b0]"
        >
          Remove
        </button>
      )}
    </div>
  );
}
