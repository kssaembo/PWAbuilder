export interface PWAConfig {
  webUrl: string;
  appName: string;
  shortName: string;
  themeColor: string;
  backgroundColor: string;
  iconUrl: string | null; // Data URL of the uploaded icon
  splashUrl: string | null; // Data URL of the uploaded splash image
  displayMode: 'standalone'; // Fixed as per requirements
  orientation: 'any' | 'landscape' | 'portrait';
  
  // Deployment strategy
  deployPath: 'root' | 'subfolder';
  subfolderName: string;
}

export const DEFAULT_CONFIG: PWAConfig = {
  webUrl: 'https://',
  appName: '나의 멋진 앱',
  shortName: 'MyApp',
  themeColor: '#3b82f6',
  backgroundColor: '#ffffff',
  iconUrl: null,
  splashUrl: null,
  displayMode: 'standalone',
  orientation: 'any',
  deployPath: 'root',
  subfolderName: 'app',
};