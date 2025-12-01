import React, { useState, useEffect } from 'react';
import { PWAConfig } from '../types';
import { ChevronLeft, Home, RotateCw, WifiOff, AlertTriangle } from 'lucide-react';

interface PreviewFrameProps {
  config: PWAConfig;
  isSimulatedOffline: boolean;
}

const PreviewFrame: React.FC<PreviewFrameProps> = ({ config, isSimulatedOffline }) => {
  const [showSplash, setShowSplash] = useState(true);
  const [loading, setLoading] = useState(true);

  // Re-trigger splash when config changes significantly
  useEffect(() => {
    setShowSplash(true);
    setLoading(true);
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 2000); // 2 second splash duration
    return () => clearTimeout(timer);
  }, [config.webUrl, config.themeColor, config.backgroundColor, config.splashUrl]);

  return (
    <div className="relative mx-auto border-gray-800 bg-gray-800 border-[14px] rounded-[2.5rem] h-[640px] w-[320px] shadow-xl flex flex-col overflow-hidden ring-1 ring-gray-700">
      {/* Phone Hardware Buttons */}
      <div className="h-[32px] w-[3px] bg-gray-800 absolute -left-[17px] top-[72px] rounded-l-lg"></div>
      <div className="h-[46px] w-[3px] bg-gray-800 absolute -left-[17px] top-[124px] rounded-l-lg"></div>
      <div className="h-[46px] w-[3px] bg-gray-800 absolute -left-[17px] top-[178px] rounded-l-lg"></div>
      <div className="h-[64px] w-[3px] bg-gray-800 absolute -right-[17px] top-[142px] rounded-r-lg"></div>
      
      {/* Status Bar */}
      <div className="bg-black h-7 w-full flex justify-between items-center px-5 text-[10px] text-white select-none z-20">
         <span>9:41</span>
         <div className="flex gap-1.5">
            <div className="w-3 h-3 bg-white rounded-full opacity-20"></div>
            <div className="w-3 h-3 bg-white rounded-full opacity-20"></div>
         </div>
      </div>

      {/* App Shell */}
      <div className="flex-1 relative bg-white flex flex-col w-full h-full overflow-hidden">
        
        {/* Loading Indicator (Top Bar) */}
        {!showSplash && loading && (
          <div className="absolute top-0 left-0 w-full h-1 z-20">
              <div className="h-full animate-pulse" style={{ backgroundColor: config.themeColor, width: '60%' }}></div>
          </div>
        )}

        {/* 1. Splash Screen Layer */}
        {showSplash && (
          <div 
            className="absolute inset-0 z-50 flex flex-col items-center justify-center transition-opacity duration-500"
            style={{ backgroundColor: config.backgroundColor }}
          >
            {config.splashUrl ? (
                <img src={config.splashUrl} alt="Splash" className="w-full h-full object-cover" />
            ) : (
                <div className="flex flex-col items-center animate-bounce">
                    {config.iconUrl && (
                        <img src={config.iconUrl} alt="App Icon" className="w-24 h-24 rounded-2xl shadow-lg mb-4" />
                    )}
                    <h1 className="text-xl font-bold" style={{ color: config.themeColor }}>{config.appName}</h1>
                </div>
            )}
          </div>
        )}

        {/* 2. Main Content Layer (Iframe) */}
        <div className="flex-1 w-full relative bg-gray-50">
           {/* Real Iframe */}
           <iframe 
             src={config.webUrl}
             className="w-full h-full border-0"
             title="Preview"
             onLoad={() => setLoading(false)}
             sandbox="allow-forms allow-scripts allow-same-origin allow-popups allow-modals"
           />

           {/* Blocked/Error Warning Overlay (Non-intrusive) */}
           <div className="absolute bottom-2 left-2 right-2 bg-orange-100 border border-orange-200 text-orange-800 p-2 rounded text-[10px] opacity-80 pointer-events-none z-10">
               <div className="flex items-center gap-1 font-bold mb-1">
                   <AlertTriangle size={12} />
                   <span>미리보기 주의사항</span>
               </div>
               화면이 하얗게 나온다면 해당 웹사이트 보안 정책(X-Frame-Options) 때문입니다. 실제 앱에서는 정상 작동합니다.
           </div>

           {/* 3. Offline Simulation Overlay */}
           {isSimulatedOffline && (
             <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center text-white p-6 text-center z-40 backdrop-blur-sm">
                <WifiOff className="w-12 h-12 mb-4 text-gray-400" />
                <h3 className="text-lg font-bold mb-2">인터넷 연결 끊김</h3>
                <p className="text-xs text-gray-300 mb-4">네트워크 상태를 확인해주세요.</p>
                <button 
                    className="px-5 py-2 text-sm rounded-full font-bold active:scale-95 transition-transform"
                    style={{ backgroundColor: config.themeColor }}
                >
                    재시도
                </button>
             </div>
           )}
        </div>

        {/* 4. Native Toolbar (JavaScript Implemented in PWA) */}
        <div className="h-[50px] bg-white border-t border-gray-200 flex justify-around items-center shrink-0 z-30 pb-1">
            <button className="p-2 text-gray-600 active:bg-gray-100 rounded-full active:scale-95 transition">
                <ChevronLeft className="w-6 h-6" />
            </button>
            <button className="p-2 text-gray-600 active:bg-gray-100 rounded-full active:scale-95 transition">
                <Home className="w-6 h-6" />
            </button>
            <button className="p-2 text-gray-600 active:bg-gray-100 rounded-full active:scale-95 transition">
                <RotateCw className="w-6 h-6" />
            </button>
        </div>
      </div>
    </div>
  );
};

export default PreviewFrame;