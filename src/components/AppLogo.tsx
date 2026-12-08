import React, { useState } from 'react';
import { Sprout } from 'lucide-react';

interface AppLogoProps {
  sizeClass?: string;
}

export function AppLogo({ sizeClass = 'w-10 h-10' }: AppLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div
        className={`${sizeClass} rounded-full bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-[#10B981] shrink-0`}
      >
        <Sprout className="w-1/2 h-1/2" />
      </div>
    );
  }

  return (
    <img
      src="/assets/aistudio/image_04a06f37.png"
      alt="AGROSMART V2.5 logo"
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${sizeClass} rounded-full object-cover border border-emerald-500/40 bg-[#0A0F0D] shrink-0`}
    />
  );
}
