import { useId, useRef, useState } from 'react';
import { Camera, ImagePlus, LoaderCircle } from 'lucide-react';
import { repo } from '../../data';
import type { ID } from '../../data/types';
import { compressImage } from '../../services/media';
import { MediaImage } from '../../ui/MediaImage';

/** Upload or take a photo. Photos are scaled to 1600px and stored offline as Blobs. */
export function PhotoPicker({ imageId, alt, onChange, label = 'Photo' }: { imageId: ID | null; alt: string; onChange: (id: ID) => void; label?: string }) {
  const uploadRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const errId = useId();

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Choose a photo or picture file.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const blob = await compressImage(file);
      onChange(await repo.putMedia('image', blob));
    } catch {
      setError('This photo could not be opened. Try a JPEG or PNG.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="photo-picker" role="group" aria-label={label} aria-describedby={error ? errId : undefined}>
      <div className="photo-picker-preview">
        <MediaImage id={imageId} alt={alt || 'No photo yet'} className="photo-picker-img" />
        {busy ? (
          <span className="photo-busy" role="status">
            <LoaderCircle aria-hidden="true" className="spin" /> Saving photo
          </span>
        ) : null}
      </div>
      <div className="photo-picker-actions">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => uploadRef.current?.click()} disabled={busy}>
          <ImagePlus aria-hidden="true" />
          {imageId ? 'Replace photo' : 'Upload photo'}
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => cameraRef.current?.click()} disabled={busy}>
          <Camera aria-hidden="true" />
          Take photo
        </button>
      </div>
      <input ref={uploadRef} type="file" accept="image/*" hidden onChange={(e) => void onFile(e.target.files?.[0])} aria-label={`Upload ${label.toLowerCase()}`} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void onFile(e.target.files?.[0])} aria-label={`Take ${label.toLowerCase()} with camera`} />
      {error ? <p id={errId} className="field-error">{error}</p> : null}
    </div>
  );
}
