'use client';

import { useState } from 'react';
import Image, { type ImageProps } from 'next/image';

/** Keep unavailable supplier photos from leaving broken images in the store. */
export default function ProductImage({ src, alt, onError, unoptimized, ...props }: ImageProps) {
  const [failedSource, setFailedSource] = useState<ImageProps['src'] | null>(null);
  const resolvedSrc = failedSource === src ? '/images/ishara-emblem.png' : src;
  const bypassOptimizer =
    unoptimized ?? (typeof resolvedSrc === 'string' && resolvedSrc.startsWith('/api/uploads/'));

  return (
    <Image
      {...props}
      alt={alt}
      src={resolvedSrc}
      unoptimized={bypassOptimizer}
      onError={(event) => {
        if (failedSource !== src) setFailedSource(src);
        onError?.(event);
      }}
    />
  );
}
