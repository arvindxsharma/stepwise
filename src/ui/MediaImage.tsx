import { ImageOff } from 'lucide-react';
import { useMediaUrl } from '../data/hooks';
import type { ID } from '../data/types';

interface Props {
  id: ID | null | undefined;
  alt: string;
  className?: string;
  /** Decorative copies (e.g. a thumbnail next to the same title) use empty alt. */
  decorative?: boolean;
}

export function MediaImage({ id, alt, className, decorative }: Props) {
  const url = useMediaUrl(id);
  if (!id) {
    return (
      <div className={`media-placeholder ${className ?? ''}`} role={decorative ? undefined : 'img'} aria-label={decorative ? undefined : alt}>
        <ImageOff aria-hidden="true" />
      </div>
    );
  }
  if (!url) return <div className={`media-placeholder ${className ?? ''}`} aria-hidden="true" />;
  return <img className={className} src={url} alt={decorative ? '' : alt} draggable={false} />;
}
