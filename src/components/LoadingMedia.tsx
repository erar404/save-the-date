"use client";

import { useEffect, useState } from "react";

/** Marks a picture or frame until it arrives, so its empty space pulses. */
function useLoading() {
  const [loading, setLoading] = useState(true);
  // A frame that loaded before the page woke up sends no event, so stop waiting after a while.
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 12000);
    return () => clearTimeout(timer);
  }, []);
  return { loading: loading || undefined, done: () => setLoading(false) };
}

export function LoadingImage(props: React.ImgHTMLAttributes<HTMLImageElement>) {
  const { loading, done } = useLoading();
  return (
    // Signed, short-lived addresses, so next/image would have nothing stable to cache.
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img
      {...props}
      data-loading={loading}
      // It may have arrived before the page woke up.
      ref={(img) => {
        if (img?.complete && loading) done();
      }}
      onLoad={done}
      onError={done}
    />
  );
}

export function LoadingFrame(props: React.IframeHTMLAttributes<HTMLIFrameElement>) {
  const { loading, done } = useLoading();
  return <iframe {...props} data-loading={loading} onLoad={done} />;
}
