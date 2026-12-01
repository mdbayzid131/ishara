'use client';

import React, { useRef, useState } from 'react';
import { Upload, Loader2, AlertCircle } from 'lucide-react';

interface ImageUploadButtonProps {
  multiple?: boolean;
  compact?: boolean;
  label?: string;
  onUploaded: (urls: string[]) => void;
}

export default function ImageUploadButton({
  multiple = false,
  compact = false,
  label,
  onUploaded,
}: ImageUploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setIsUploading(true);
    setUploadError('');

    try {
      const formData = new FormData();
      for (const file of Array.from(fileList)) {
        formData.append('files', file);
      }

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success || !Array.isArray(data.urls)) {
        throw new Error(data.error || 'Failed to upload image.');
      }

      onUploaded(data.urls);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setIsUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className={compact ? 'inline-flex flex-col gap-1' : 'space-y-2'}>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        multiple={multiple}
        onChange={handleFileChange}
        className="hidden"
      />

      {compact ? (
        <button
          type="button"
          disabled={isUploading}
          onClick={() => inputRef.current?.click()}
          className="px-2.5 py-1.5 bg-page hover:bg-subtle border border-line rounded-lg text-[11px] font-semibold text-ink inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
        >
          {isUploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-ink" />
          ) : (
            <Upload className="w-3.5 h-3.5 text-brand-ink" />
          )}
          <span>{isUploading ? 'Uploading…' : label || 'Upload Photo'}</span>
        </button>
      ) : (
        <button
          type="button"
          disabled={isUploading}
          onClick={() => inputRef.current?.click()}
          className="w-full py-5 px-4 border-2 border-dashed border-line hover:border-brand rounded-2xl bg-page/60 hover:bg-brand-soft/40 transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          {isUploading ? (
            <Loader2 className="w-6 h-6 animate-spin text-brand-ink" />
          ) : (
            <Upload className="w-6 h-6 text-brand-ink" />
          )}
          <span className="text-xs font-bold text-ink">
            {isUploading
              ? 'Uploading image(s)…'
              : label || (multiple ? 'Choose Photos from Computer (JPG, PNG, WEBP)' : 'Choose Photo from Computer')}
          </span>
          <span className="text-[11px] text-muted">
            {multiple ? 'Select one or multiple files (max 5 MB each)' : 'JPG, PNG, WEBP, AVIF (max 5 MB)'}
          </span>
        </button>
      )}

      {uploadError && (
        <p role="alert" className="text-[11px] font-semibold text-red-700 flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{uploadError}</span>
        </p>
      )}
    </div>
  );
}
