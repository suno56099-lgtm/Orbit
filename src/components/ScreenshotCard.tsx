import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';

interface ScreenshotCardProps {
  source: string;
  appName: string;
  index: number;
}

export const ScreenshotCard: React.FC<ScreenshotCardProps> = ({ source, appName, index }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [source]);

  if (source && !source.startsWith('preset:') && !imgFailed) {
    return (
      <div className="snap-start shrink-0 w-[250px] sm:w-[320px] lg:w-[340px] aspect-[16/10] rounded-[20px] overflow-hidden bg-[#1C1C1E] shadow-sm">
        <img
          src={source}
          alt={`${appName} — ${index + 1}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="snap-start shrink-0 w-[250px] sm:w-[320px] lg:w-[340px] aspect-[16/10] rounded-[20px] overflow-hidden bg-[#2C2C2E] shadow-sm flex flex-col items-center justify-center gap-2 text-[#A1A1AA]">
      <ImageOff className="w-6 h-6 opacity-60" />
      <span className="text-xs font-medium">تعذّر تحميل المعاينة</span>
    </div>
  );
};
