import { useState, type ImgHTMLAttributes } from "react";
import { clsx } from "clsx";

type AssetDomain =
  | "library"
  | "gym"
  | "auditorium"
  | "facility"
  | "lab"
  | "classroom"
  | "study-room"
  | "generic";

const PLACEHOLDERS: Record<AssetDomain, string> = {
  library: "/images/placeholders/library-800.webp",
  gym: "/images/placeholders/gym-800.webp",
  auditorium: "/images/placeholders/auditorium-800.webp",
  facility: "/images/placeholders/facility-800.webp",
  lab: "/images/placeholders/lab-800.webp",
  classroom: "/images/placeholders/classroom-800.webp",
  "study-room": "/images/placeholders/study-room-800.webp",
  generic: "/images/placeholders/generic-800.webp",
};

interface AssetImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src?: string | null;
  domain?: AssetDomain;
  alt?: string;
  width?: number;
  height?: number;
  className?: string;
  aspectRatio?: string;
}

export function AssetImage({
  src,
  domain = "generic",
  alt = "",
  width = 800,
  height = 600,
  className,
  aspectRatio = "4 / 3",
  ...props
}: AssetImageProps) {
  const [imageSrc, setImageSrc] = useState<string>(src ?? PLACEHOLDERS[domain]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const handleLoad = () => setLoading(false);
  const handleError = () => {
    if (!error) {
      setError(true);
      setImageSrc(PLACEHOLDERS.generic);
    } else {
      setLoading(false);
    }
  };

  return (
    <div
      className={clsx(
        "relative overflow-hidden bg-surface rounded-lg",
        className
      )}
      style={{ aspectRatio }}
    >
      {loading && (
        <div
          className="absolute inset-0 animate-pulse bg-slate-100 dark:bg-navy-50"
          aria-hidden="true"
        />
      )}
      <img
        src={imageSrc}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        onLoad={handleLoad}
        onError={handleError}
        className={clsx(
          "w-full h-full object-cover transition-opacity duration-200",
          loading ? "opacity-0" : "opacity-100"
        )}
        {...props}
      />
    </div>
  );
}
