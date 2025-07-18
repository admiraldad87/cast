// Push Notifications Utility Functions

interface PushSubscriptionData {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export class PushNotificationService {
  private static instance: PushNotificationService;
  private registration: ServiceWorkerRegistration | null = null;
  private subscription: PushSubscription | null = null;

  private constructor() {}

  public static getInstance(): PushNotificationService {
    if (!PushNotificationService.instance) {
      PushNotificationService.instance = new PushNotificationService();
    }
    return PushNotificationService.instance;
  }

  // Initialize service worker and check for push support
  public async initialize(): Promise<boolean> {
    console.log('🔔 Initializing push notifications...');
    
    // Check individual APIs with detailed logging
    const serviceWorkerSupported = 'serviceWorker' in navigator;
    const pushManagerSupported = 'PushManager' in window;
    const notificationSupported = 'Notification' in window;
    
    console.log('🔍 Push notification API support check:', {
      serviceWorker: serviceWorkerSupported,
      pushManager: pushManagerSupported,
      notification: notificationSupported,
      userAgent: navigator.userAgent
    });
    
    // Check if we're in a desktop browser environment
    const isDesktop = !navigator.userAgent.match(/Mobile|Android|iPhone|iPad/);
    console.log('🖥️ Browser environment:', { isDesktop, userAgent: navigator.userAgent });
    
    // For desktop Chrome, we expect all APIs to be available
    if (isDesktop && (!notificationSupported || !serviceWorkerSupported || !pushManagerSupported)) {
      console.warn('⚠️ Some notification APIs missing on desktop - may be blocked by security settings');
      // Still allow initialization for basic notifications
      return true;
    }
    
    // For mobile or limited environments, only require basic Notification API
    if (!notificationSupported) {
      console.warn('❌ Notifications not supported - this is required');
      return false;
    }
    
    console.log('✅ Push notification APIs available');
    return true;

    try {
      // Register service worker
      console.log('📋 Registering service worker...');
      this.registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      });
      console.log('✅ Service Worker registered successfully:', this.registration);
      
      // Wait for service worker to be ready
      await navigator.serviceWorker.ready;
      console.log('🚀 Service Worker is ready');
      
      // Check for existing subscription
      this.subscription = await this.registration.pushManager.getSubscription();
      console.log('📱 Existing subscription:', this.subscription ? 'Found' : 'None');
      
      return true;
    } catch (error) {
      console.error('❌ Service Worker registration failed:', error);
      return false;
    }
  }

  // Request notification permission
  public async requestPermission(): Promise<NotificationPermission> {
    console.log('🔐 Requesting notification permission...');
    
    if (!('Notification' in window)) {
      console.error('❌ Notifications not supported in this browser');
      throw new Error('Notifications not supported');
    }

    let permission = Notification.permission;
    console.log('📋 Current permission status:', permission);
    
    if (permission === 'default') {
      console.log('🔔 Requesting permission from user...');
      permission = await Notification.requestPermission();
      console.log('✅ Permission result:', permission);
    }

    return permission;
  }

  // Subscribe to push notifications
  public async subscribe(): Promise<PushSubscription | null> {
    if (!this.registration) {
      throw new Error('Service Worker not registered');
    }

    const permission = await this.requestPermission();
    if (permission !== 'granted') {
      throw new Error('Notification permission denied');
    }

    try {
      // Generate VAPID key pair on the server and use public key here
      const response = await fetch('/api/push-notifications/vapid-key');
      const { publicKey } = await response.json();

      this.subscription = await this.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(publicKey)
      });

      // Send subscription to server
      await this.sendSubscriptionToServer(this.subscription);
      
      return this.subscription;
    } catch (error) {
      console.error('Push subscription failed:', error);
      return null;
    }
  }

  // Unsubscribe from push notifications
  public async unsubscribe(): Promise<boolean> {
    if (!this.subscription) {
      return true;
    }

    try {
      const success = await this.subscription.unsubscribe();
      if (success) {
        // Remove subscription from server
        await fetch('/api/push-notifications/unsubscribe', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.getAuthToken()}`
          },
          body: JSON.stringify({
            endpoint: this.subscription.endpoint
          })
        });
        
        this.subscription = null;
      }
      return success;
    } catch (error) {
      console.error('Unsubscribe failed:', error);
      return false;
    }
  }

  // Check if user is subscribed
  public async isSubscribed(): Promise<boolean> {
    if (!this.registration) {
      return false;
    }

    this.subscription = await this.registration.pushManager.getSubscription();
    return this.subscription !== null;
  }

  // Get current subscription
  public getSubscription(): PushSubscription | null {
    return this.subscription;
  }

  // Send subscription data to server
  private async sendSubscriptionToServer(subscription: PushSubscription): Promise<void> {
    const subscriptionData: PushSubscriptionData = {
      endpoint: subscription.endpoint,
      keys: {
        p256dh: this.arrayBufferToBase64(subscription.getKey('p256dh')!),
        auth: this.arrayBufferToBase64(subscription.getKey('auth')!)
      }
    };

    await fetch('/api/push-notifications/subscribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.getAuthToken()}`
      },
      body: JSON.stringify(subscriptionData)
    });
  }

  // Utility function to convert VAPID key
  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  // Convert ArrayBuffer to Base64
  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    bytes.forEach((b) => binary += String.fromCharCode(b));
    return window.btoa(binary);
  }

  // Get auth token from storage
  private getAuthToken(): string {
    // Get token from cookie or localStorage based on your auth system
    const cookies = document.cookie.split(';');
    for (let cookie of cookies) {
      const [name, value] = cookie.trim().split('=');
      if (name === 'auth-token') {
        return value;
      }
    }
    return '';
  }

  // Test notification
  public async sendTestNotification(): Promise<void> {
    if (Notification.permission === 'granted') {
      new Notification('OurCasts Test', {
        body: 'Push notifications are working!',
        icon: '/favicon.ico',
        tag: 'test-notification'
      });
    }
  }

  // Subscribe to specific notification types
  public async subscribeToNotifications(types: string[]): Promise<void> {
    await fetch('/api/push-notifications/preferences', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.getAuthToken()}`
      },
      body: JSON.stringify({ types })
    });
  }
}

// Export singleton instance
export const pushNotificationService = PushNotificationService.getInstance();