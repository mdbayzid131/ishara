'use client';

import { useState } from 'react';
import Image, { type ImageProps } from 'next/image';

/** Keep unavailable supplier photos from leaving broken images in the store. */
export default function ProductImage({ src, alt, onError, ...props }: ImageProps) {
  const [failedSource, setFailedSource] = useState<ImageProps['src'] | null>(null);
  return <Image {...props} alt={alt} src={failedSource === src ? '/images/ishara-emblem.png' : src}
    onError={(event) => { if (failedSource !== src) setFailedSource(src); onError?.(event); }} />;
}
