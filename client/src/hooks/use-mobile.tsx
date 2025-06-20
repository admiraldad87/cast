import { useState, useEffect, useCallback } from 'react';
// import { useWebSocket } from '@/contexts/websocket-context'; // Temporarily disabled

interface MobileSettings {
  deviceToken?: string;
  deviceType?: 'ios' | 'android' | 'web';
  isMobileApp: boolean;
  isWebView: boolean;
}

// Simple hook that just returns whether the user is on a mobile device
export function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);
  
  useEffect(() => {
    const checkMobile = () => {
      const userAgent = navigator.userAgent.toLowerCase();
      const isMobileDevice = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/.test(userAgent);
      setIsMobile(isMobileDevice);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => {
      window.removeEventListener('resize', checkMobile);
    };
  }, []);
  
  return isMobile;
}

// This hook helps with mobile integration, 
// providing methods to interact with a WebView container app
export function useMobile() {
  const [settings, setSettings] = useState<MobileSettings>({
    isMobileApp: false,
    isWebView: false
  });
  // const { connected, sendMessage } = useWebSocket(); // Temporarily disabled
  const connected = false;
  const sendMessage = () => {};

  // Detect if the app is running in a mobile WebView
  useEffect(() => {
    // Check for mobile app integration
    const userAgent = navigator.userAgent.toLowerCase();
    const isAndroid = userAgent.indexOf('android') > -1;
    const isIOS = /iphone|ipad|ipod/.test(userAgent);
    
    // Check for specific WebView indicators
    // These need to match what the mobile app sets
    const isWebView = 
      userAgent.indexOf('ourcasts-app') > -1 || 
      // More specific WebView detection can be added here
      (window as any).navigator.standalone === true;
      
    const isMobileApp = (isAndroid || isIOS) && isWebView;
    
    // Determine device type
    let deviceType: 'ios' | 'android' | 'web' = 'web';
    if (isMobileApp) {
      deviceType = isIOS ? 'ios' : 'android';
    }
    
    // Check for device token in localStorage
    const deviceToken = localStorage.getItem('device_push_token') || undefined;
    
    setSettings({
      deviceToken,
      deviceType,
      isMobileApp,
      isWebView
    });
    
    // Listen for messages from the native app
    window.addEventListener('message', handleNativeMessage);
    
    return () => {
      window.removeEventListener('message', handleNativeMessage);
    };
  }, []);
  
  // Register the device push token with the WebSocket server
  useEffect(() => {
    if (connected && settings.deviceToken && settings.isMobileApp) {
      sendMessage({
        type: 'register_device',
        deviceToken: settings.deviceToken,
        deviceType: settings.deviceType
      });
      
      console.log('Registered mobile device with WebSocket server');
    }
  }, [connected, settings.deviceToken, settings.deviceType, settings.isMobileApp, sendMessage]);
  
  // Handle messages from the native app
  const handleNativeMessage = useCallback((event: MessageEvent) => {
    const { data } = event;
    
    try {
      // The native app should send data in JSON format
      const parsedData = typeof data === 'string' ? JSON.parse(data) : data;
      
      console.log('Received message from native app:', parsedData);
      
      // Handle device token registration
      if (parsedData.type === 'register_push_token' && parsedData.token) {
        localStorage.setItem('device_push_token', parsedData.token);
        
        setSettings(prev => ({
          ...prev,
          deviceToken: parsedData.token
        }));
        
        // Register with WebSocket if already connected
        if (connected) {
          sendMessage({
            type: 'register_device',
            deviceToken: parsedData.token,
            deviceType: settings.deviceType
          });
        }
      }
    } catch (error) {
      console.error('Error processing message from native app:', error);
    }
  }, [connected, sendMessage, settings.deviceType]);
  
  // Function to send message to the native app
  const sendToNativeApp = useCallback((message: any) => {
    if (!settings.isWebView) {
      console.warn('Cannot send to native app: not in a WebView');
      return false;
    }
    
    try {
      // The 'ReactNativeWebView' global is provided by React Native WebView
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(
          typeof message === 'string' ? message : JSON.stringify(message)
        );
        return true;
      }
      
      // For other WebView implementations, use window.webkit.messageHandlers for iOS
      // or window.AndroidInterface for Android
      if (settings.deviceType === 'ios' && window.webkit?.messageHandlers?.webviewMessageHandler) {
        window.webkit.messageHandlers.webviewMessageHandler.postMessage(message);
        return true;
      }
      
      if (settings.deviceType === 'android' && window.AndroidInterface) {
        window.AndroidInterface.postMessage(
          typeof message === 'string' ? message : JSON.stringify(message)
        );
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error sending message to native app:', error);
      return false;
    }
  }, [settings.isWebView, settings.deviceType]);
  
  return {
    ...settings,
    sendToNativeApp
  };
}

// Add global interface extensions for TypeScript
declare global {
  interface Window {
    ReactNativeWebView?: {
      postMessage: (message: string) => void;
    };
    webkit?: {
      messageHandlers: {
        webviewMessageHandler: {
          postMessage: (message: any) => void;
        };
      };
    };
    AndroidInterface?: {
      postMessage: (message: string) => void;
    };
  }
}