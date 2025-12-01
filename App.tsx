import React, { useState, useMemo, useEffect } from 'react';
import { PWAConfig, DEFAULT_CONFIG } from './types';
import { generateManifest, generateServiceWorker, generateHTML } from './utils/generator';
import PreviewFrame from './components/PreviewFrame';
import CodeBlock from './components/CodeBlock';
import JSZip from 'jszip';
import { 
  Settings, 
  Code, 
  Download, 
  Upload, 
  Palette, 
  Globe, 
  Info,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Smartphone,
  Image as ImageIcon,
  Wand2,
  FolderTree,
  AlertOctagon,
  FileArchive,
  RefreshCcw,
  AlertTriangle
} from 'lucide-react';

const App: React.FC = () => {
  const [config, setConfig] = useState<PWAConfig>(DEFAULT_CONFIG);
  const [currentStep, setCurrentStep] = useState(1); // 1: Info, 2: Design, 3: Download
  const [isOfflineSimulated, setIsOfflineSimulated] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [resetKey, setResetKey] = useState(0); // Used to force-reset file inputs
  const [confirmReset, setConfirmReset] = useState(false); // Inline confirm state

  // Handlers
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'icon' | 'splash') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (type === 'icon') {
            setConfig(prev => ({ ...prev, iconUrl: reader.result as string }));
        } else {
            setConfig(prev => ({ ...prev, splashUrl: reader.result as string }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUseDemoUrl = () => {
      setConfig(prev => ({
          ...prev,
          webUrl: 'https://ko.m.wikipedia.org/wiki/%EC%9C%84%ED%82%A4%EB%B0%B1%EA%B3%BC:%EB%8C%80%EB%AC%B8',
          appName: '위키백과 PWA',
          shortName: '위키백과'
      }));
  };

  const handleReset = () => {
      if (confirmReset) {
          // Second click: Perform Reset
          setConfig(DEFAULT_CONFIG);
          setCurrentStep(1);
          setIsOfflineSimulated(false);
          setResetKey(prev => prev + 1); // Force re-render of file inputs to clear them
          setConfirmReset(false);
      } else {
          // First click: Ask for confirmation
          setConfirmReset(true);
      }
  };

  // Auto-cancel confirmation after 3 seconds
  useEffect(() => {
      if (confirmReset) {
          const timer = setTimeout(() => setConfirmReset(false), 3000);
          return () => clearTimeout(timer);
      }
  }, [confirmReset]);

  const manifestCode = useMemo(() => generateManifest(config), [config]);
  const swCode = useMemo(() => generateServiceWorker(config), [config]);
  const htmlCode = useMemo(() => generateHTML(config), [config]);

  const handleDownloadZip = async () => {
      setIsZipping(true);
      try {
          const zip = new JSZip();

          // Add Core Files
          zip.file("index.html", htmlCode);
          zip.file("manifest.json", manifestCode);
          zip.file("service-worker.js", swCode);

          // Process and Add Icon
          if (config.iconUrl) {
              const img = new Image();
              img.src = config.iconUrl;
              await new Promise<void>((resolve) => {
                  img.onload = () => {
                      // 192x192
                      const canvas192 = document.createElement('canvas');
                      canvas192.width = 192; canvas192.height = 192;
                      const ctx192 = canvas192.getContext('2d');
                      ctx192?.drawImage(img, 0, 0, 192, 192);
                      canvas192.toBlob((blob) => {
                          if (blob) zip.file("icon-192.png", blob);
                          
                          // 512x512
                          const canvas512 = document.createElement('canvas');
                          canvas512.width = 512; canvas512.height = 512;
                          const ctx512 = canvas512.getContext('2d');
                          ctx512?.drawImage(img, 0, 0, 512, 512);
                          canvas512.toBlob((blob2) => {
                              if (blob2) zip.file("icon-512.png", blob2);
                              resolve();
                          }, 'image/png');
                      }, 'image/png');
                  };
              });
          }

          // Add Splash
          if (config.splashUrl) {
              const response = await fetch(config.splashUrl);
              const blob = await response.blob();
              zip.file("splash.png", blob);
          }

          // Generate Zip
          const content = await zip.generateAsync({ type: "blob" });
          const url = URL.createObjectURL(content);
          const a = document.createElement('a');
          a.href = url;
          a.download = "pwa-bundle.zip";
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
      } catch (error) {
          console.error("Failed to zip", error);
          alert("파일 압축 중 오류가 발생했습니다.");
      } finally {
          setIsZipping(false);
      }
  };

  // Stepper UI Component
  const Stepper = () => (
    <div className="flex items-center justify-between mb-8 px-2">
       {[1, 2, 3].map((step) => (
           <div key={step} className="flex flex-col items-center relative z-10">
               <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${step <= currentStep ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' : 'bg-gray-800 text-gray-500 border border-gray-700'}`}>
                   {step < currentStep ? <CheckCircle2 size={18} /> : step}
               </div>
               <span className={`text-xs mt-2 font-medium ${step <= currentStep ? 'text-blue-400' : 'text-gray-600'}`}>
                   {step === 1 ? '앱 정보' : step === 2 ? '디자인 설정' : '다운로드'}
               </span>
           </div>
       ))}
       {/* Connecting Lines */}
       <div className="absolute left-0 top-4 w-full h-0.5 bg-gray-800 -z-0 hidden md:block" style={{width: 'calc(100% - 3rem)', left: '1.5rem'}}>
          <div className="h-full bg-blue-600 transition-all duration-500" style={{ width: `${(currentStep - 1) * 50}%` }}></div>
       </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col lg:flex-row font-sans">
      
      {/* Left Panel: Builder Wizard */}
      <div className="w-full lg:w-5/12 p-6 lg:p-8 overflow-y-hidden border-r border-gray-800 bg-gray-900 flex flex-col h-screen">
        <header className="mb-8 shrink-0">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Smartphone className="text-white" size={20} />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
                권쌤 <span className="text-blue-400">PWA Builder</span>
            </h1>
          </div>
          <p className="text-gray-400 text-sm">웹사이트를 입력하면 모바일 앱(PWA) 필수 파일을 자동으로 생성해줍니다.</p>
        </header>

        <div className="shrink-0">
            <Stepper />
        </div>

        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            {currentStep === 1 && (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300 pb-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                            <Globe className="text-blue-500" /> 기본 정보 입력
                        </h2>
                        <button 
                            onClick={handleUseDemoUrl}
                            className="text-xs bg-gray-800 hover:bg-gray-700 text-blue-300 border border-blue-900/50 px-3 py-1.5 rounded-full flex items-center gap-1 transition"
                        >
                            <Wand2 size={12} /> 예시 사이트로 테스트
                        </button>
                    </div>
                    
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">웹사이트 주소 (URL) <span className="text-red-500">*</span></label>
                            <input 
                                type="url" 
                                value={config.webUrl}
                                onChange={(e) => setConfig({...config, webUrl: e.target.value})}
                                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-white placeholder-gray-500"
                                placeholder="https://example.com"
                            />
                            <p className="text-xs text-gray-500 mt-1">앱으로 만들고 싶은 기존 웹사이트의 전체 주소를 입력하세요.</p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">앱 이름 <span className="text-red-500">*</span></label>
                            <input 
                                type="text" 
                                value={config.appName}
                                onChange={(e) => setConfig({...config, appName: e.target.value})}
                                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 outline-none transition text-white"
                                placeholder="예: 나의 멋진 앱"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">단축 이름 (Short Name)</label>
                            <input 
                                type="text" 
                                value={config.shortName}
                                onChange={(e) => setConfig({...config, shortName: e.target.value})}
                                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 outline-none transition text-white"
                                placeholder="예: MyApp (홈 화면에 표시됨)"
                            />
                        </div>
                    </div>
                </div>
            )}

            {currentStep === 2 && (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300 pb-4">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <Palette className="text-purple-500" /> 디자인 설정
                    </h2>

                    {/* Icons & Splash */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">앱 아이콘</label>
                            <label className={`aspect-square border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition relative overflow-hidden group ${config.iconUrl ? 'border-blue-500 bg-gray-800' : 'border-gray-700 hover:border-gray-500 bg-gray-800'}`}>
                                <input 
                                    key={`icon-${resetKey}`} 
                                    type="file" 
                                    accept="image/png, image/jpeg" 
                                    onChange={(e) => handleImageUpload(e, 'icon')} 
                                    className="hidden" 
                                />
                                {config.iconUrl ? (
                                    <>
                                        <img src={config.iconUrl} alt="Icon" className="w-full h-full object-cover" />
                                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                                            <span className="text-xs text-white font-bold">변경</span>
                                        </div>
                                    </>
                                ) : (
                                    <div className="text-center p-2">
                                        <Upload className="mx-auto text-gray-500 mb-1" size={24} />
                                        <span className="text-xs text-gray-400 block">업로드</span>
                                        <span className="text-[10px] text-gray-600 block">(512px 권장)</span>
                                    </div>
                                )}
                            </label>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">스플래시 화면</label>
                            <label className={`aspect-square border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition relative overflow-hidden group ${config.splashUrl ? 'border-blue-500 bg-gray-800' : 'border-gray-700 hover:border-gray-500 bg-gray-800'}`}>
                                <input 
                                    key={`splash-${resetKey}`}
                                    type="file" 
                                    accept="image/png, image/jpeg" 
                                    onChange={(e) => handleImageUpload(e, 'splash')} 
                                    className="hidden" 
                                />
                                {config.splashUrl ? (
                                    <>
                                        <img src={config.splashUrl} alt="Splash" className="w-full h-full object-cover" />
                                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                                            <span className="text-xs text-white font-bold">변경</span>
                                        </div>
                                    </>
                                ) : (
                                    <div className="text-center p-2">
                                        <ImageIcon className="mx-auto text-gray-500 mb-1" size={24} />
                                        <span className="text-xs text-gray-400 block">업로드</span>
                                        <span className="text-[10px] text-gray-600 block">(선택사항)</span>
                                    </div>
                                )}
                            </label>
                        </div>
                    </div>

                    {/* Colors */}
                    <div className="space-y-4 bg-gray-800/50 p-4 rounded-xl border border-gray-800">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">테마 색상 (상단 바)</label>
                            <div className="flex gap-3 items-center">
                                <input 
                                    type="color" 
                                    value={config.themeColor}
                                    onChange={(e) => setConfig({...config, themeColor: e.target.value})}
                                    className="w-10 h-10 rounded cursor-pointer bg-transparent border-none"
                                />
                                <input 
                                    type="text"
                                    value={config.themeColor}
                                    onChange={(e) => setConfig({...config, themeColor: e.target.value})}
                                    className="bg-gray-800 border border-gray-600 rounded px-3 py-1 text-sm text-white font-mono uppercase w-24"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">배경 색상 (스플래시 배경)</label>
                            <div className="flex gap-3 items-center">
                                <input 
                                    type="color" 
                                    value={config.backgroundColor}
                                    onChange={(e) => setConfig({...config, backgroundColor: e.target.value})}
                                    className="w-10 h-10 rounded cursor-pointer bg-transparent border-none"
                                />
                                <input 
                                    type="text"
                                    value={config.backgroundColor}
                                    onChange={(e) => setConfig({...config, backgroundColor: e.target.value})}
                                    className="bg-gray-800 border border-gray-600 rounded px-3 py-1 text-sm text-white font-mono uppercase w-24"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex items-start gap-2 text-xs text-gray-400 bg-gray-800 p-3 rounded-lg">
                        <Info size={14} className="mt-0.5 text-blue-400 shrink-0" />
                        <p>자동 회전 기능(가로모드)은 기본적으로 지원하도록 설정됩니다.</p>
                    </div>
                </div>
            )}

            {currentStep === 3 && (
                <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300 pb-4">
                    <div>
                        <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-4">
                            <Download className="text-green-500" /> 파일 다운로드
                        </h2>

                        {/* Deployment Path Selector */}
                        <div className="bg-gray-800 p-4 rounded-lg mb-6 border border-gray-700">
                            <label className="block text-sm font-medium text-white mb-3">배포 경로 선택</label>
                            <div className="flex gap-4 mb-4">
                                <label className={`flex-1 flex items-center justify-center p-3 rounded-lg border cursor-pointer transition ${config.deployPath === 'root' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'}`}>
                                    <input 
                                        type="radio" 
                                        name="deployPath" 
                                        className="hidden" 
                                        checked={config.deployPath === 'root'}
                                        onChange={() => setConfig({...config, deployPath: 'root'})}
                                    />
                                    <span className="font-bold text-sm">최상위 Root (덮어쓰기)</span>
                                </label>
                                <label className={`flex-1 flex items-center justify-center p-3 rounded-lg border cursor-pointer transition ${config.deployPath === 'subfolder' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'}`}>
                                    <input 
                                        type="radio" 
                                        name="deployPath" 
                                        className="hidden" 
                                        checked={config.deployPath === 'subfolder'}
                                        onChange={() => setConfig({...config, deployPath: 'subfolder'})}
                                    />
                                    <span className="font-bold text-sm">하위 폴더 (추천)</span>
                                </label>
                            </div>

                            {config.deployPath === 'subfolder' ? (
                                <div className="animate-in fade-in">
                                    <label className="block text-xs text-gray-400 mb-1">폴더 이름 입력 (영문)</label>
                                    <div className="flex items-center gap-2">
                                        <FolderTree size={16} className="text-gray-500" />
                                        <span className="text-gray-400">/public/</span>
                                        <input 
                                            type="text" 
                                            value={config.subfolderName}
                                            onChange={(e) => setConfig({...config, subfolderName: e.target.value.replace(/[^a-zA-Z0-9-_]/g, '')})}
                                            className="bg-gray-900 border border-gray-600 rounded px-2 py-1 text-sm text-white focus:ring-1 focus:ring-blue-500 outline-none flex-1"
                                            placeholder="folder_name"
                                        />
                                        <span className="text-gray-400">/</span>
                                    </div>
                                    <p className="text-xs text-blue-300 mt-2">
                                        * 기존 서비스를 유지하려면 이 방식을 사용하세요.
                                    </p>
                                </div>
                            ) : (
                                <div className="flex items-start gap-2 text-xs text-orange-300 bg-orange-900/30 p-2 rounded">
                                    <AlertOctagon size={14} className="mt-0.5 shrink-0" />
                                    <p>주의: 기존 index.html을 덮어쓰게 됩니다. 기존 웹사이트가 있다면 '하위 폴더' 방식을 권장합니다.</p>
                                </div>
                            )}
                        </div>
                        
                        {/* ZIP Download Button */}
                        <button 
                            onClick={handleDownloadZip}
                            disabled={isZipping || !config.iconUrl}
                            className="w-full flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-bold py-4 rounded-xl shadow-lg shadow-green-900/20 transition-all active:scale-[0.98] mb-6"
                        >
                            {isZipping ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    <span>파일 압축 생성 중...</span>
                                </>
                            ) : (
                                <>
                                    <FileArchive size={24} />
                                    <div className="text-left">
                                        <span className="block text-base leading-tight">전체 파일 일괄 다운로드 (.zip)</span>
                                        <span className="text-xs font-normal opacity-90">HTML + Manifest + SW + Icons + Splash</span>
                                    </div>
                                </>
                            )}
                        </button>
                        
                        {!config.iconUrl && (
                             <p className="text-red-400 text-xs text-center mb-4">* 아이콘을 업로드해야 압축 파일을 생성할 수 있습니다.</p>
                        )}

                        <div className="bg-blue-900/20 border border-blue-800 p-4 rounded-lg mb-6">
                            <h3 className="text-sm font-bold text-blue-300 mb-2 flex items-center gap-2">
                                <Upload size={16} /> 업로드 위치 안내
                            </h3>
                            {config.deployPath === 'subfolder' ? (
                                <div className="text-xs text-blue-200 leading-relaxed space-y-2">
                                    <p>1. 압축을 풀고 나온 파일들을 아래 폴더에 넣으세요:</p>
                                    <div className="bg-black/30 p-2 rounded font-mono text-gray-300">
                                        /public/{config.subfolderName || 'folder_name'}/
                                    </div>
                                    <p>2. Vercel 배포 후 접속 주소:</p>
                                    <div className="bg-black/30 p-2 rounded font-mono text-blue-300">
                                        https://your-site.vercel.app/{config.subfolderName || 'folder_name'}/
                                    </div>
                                    <p className="text-green-300 font-bold">* 자동으로 경로 끝에 슬래시(/)가 붙도록 설정되어 있어 404 오류가 해결됩니다.</p>
                                </div>
                            ) : (
                                <p className="text-xs text-blue-200 leading-relaxed">
                                    다운로드한 모든 파일을 저장소 최상위(Root) 또는 public 폴더 바로 아래에 업로드하세요.
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="border-t border-gray-800 pt-6">
                        <h3 className="font-bold text-white mb-2">소스 코드 확인</h3>
                         <CodeBlock title="manifest.json" code={manifestCode} />
                    </div>
                </div>
            )}
        </div>

        {/* Footer Navigation Buttons & Copyright */}
        <div className="mt-auto shrink-0">
            <div className="pt-6 flex justify-between border-t border-gray-800">
                {currentStep > 1 ? (
                    <button 
                        onClick={() => setCurrentStep(prev => prev - 1)}
                        className="flex items-center text-gray-400 hover:text-white transition px-4 py-2"
                    >
                        <ChevronLeft size={20} className="mr-1" /> 이전
                    </button>
                ) : (
                    <div></div>
                )}

                {currentStep < 3 ? (
                    <button 
                        onClick={() => {
                            if (currentStep === 1 && !config.webUrl) {
                                alert('웹사이트 주소를 입력해주세요.');
                                return;
                            }
                            setCurrentStep(prev => prev + 1);
                        }}
                        className="flex items-center bg-blue-600 hover:bg-blue-500 text-white font-bold px-6 py-2 rounded-lg transition shadow-lg shadow-blue-900/50"
                    >
                        다음 단계 <ChevronRight size={20} className="ml-1" />
                    </button>
                ) : (
                    <button 
                        type="button"
                        onClick={handleReset}
                        className={`flex items-center justify-center font-medium px-5 py-2 rounded-lg transition shadow-lg gap-2 ${confirmReset ? 'bg-red-600 hover:bg-red-500 text-white' : 'bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700'}`}
                    >
                        {confirmReset ? (
                            <>
                                <AlertTriangle size={16} /> 정말 초기화할까요?
                            </>
                        ) : (
                            <>
                                <RefreshCcw size={16} /> 처음으로
                            </>
                        )}
                    </button>
                )}
            </div>
            {/* Copyright Text */}
            <div className="py-4 text-center">
                 <p className="text-xl text-gray-500 font-bold tracking-wide">
                     ⓒ 2025. Kwon's class. All rights reserved.
                 </p>
            </div>
        </div>

      </div>

      {/* Right Panel: Live Preview */}
      <div className="w-full lg:w-7/12 bg-gray-950 flex flex-col items-center justify-center p-8 relative min-h-[700px]">
        {/* Background Ambient Light */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
           <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-blue-900/20 rounded-full blur-[100px]"></div>
           <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-900/20 rounded-full blur-[100px]"></div>
        </div>

        <div className="z-10 flex flex-col items-center gap-8 w-full">
          
          {/* Preview Controls */}
          <div className="flex items-center gap-4 bg-gray-900/80 backdrop-blur px-5 py-2.5 rounded-full border border-gray-800 shadow-xl">
             <Smartphone size={18} className="text-blue-400" />
             <span className="text-sm font-medium text-gray-200">실시간 미리보기</span>
             <div className="h-4 w-px bg-gray-700 mx-1"></div>
             
             <label className="flex items-center gap-2 cursor-pointer group">
                 <div className={`w-9 h-5 rounded-full relative transition-colors ${isOfflineSimulated ? 'bg-red-500' : 'bg-gray-700'}`}>
                     <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all duration-200 ${isOfflineSimulated ? 'left-5' : 'left-1'}`}></div>
                 </div>
                 <input type="checkbox" className="hidden" checked={isOfflineSimulated} onChange={() => setIsOfflineSimulated(!isOfflineSimulated)} />
                 <span className={`text-xs transition ${isOfflineSimulated ? 'text-red-400 font-bold' : 'text-gray-400 group-hover:text-gray-300'}`}>
                     오프라인 모드 테스트
                 </span>
             </label>
          </div>
          
          <PreviewFrame config={config} isSimulatedOffline={isOfflineSimulated} />
          
          <div className="text-center space-y-2">
            <p className="text-gray-500 text-xs max-w-sm mx-auto">
               실제 앱에서는 주소창이 사라지고(Standalone), 생성된 네비게이션 바가 하단에 표시됩니다.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
};

export default App;