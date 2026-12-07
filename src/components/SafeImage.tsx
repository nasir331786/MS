import React, { useEffect, useState } from "react";

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
  fetchPriority?: "high" | "low" | "auto";
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = "w-full h-full object-cover",
  loading = "lazy",
  fetchPriority = "auto",
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F3EDE2] via-[#FAF7F2] to-[#E9DFCE] text-[#6B6257] p-6 text-center ${className}`}
      >
        <span className="font-serif text-lg tracking-[0.18em] text-[#141210]">MAISON SHAMIMA</span>
        <span className="mt-1 text-xs tracking-widest text-[#9C7E52]">شَمِيمَة</span>
        <span className="mt-3 text-xs max-w-[18ch] opacity-80">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding={loading === "eager" ? "sync" : "async"}
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
