
import { captureException } from '@sentry/react';

interface DebugInfo {
  error?: Error;
  data?: any;
  sql?: string;
  component?: string;
}

class DebugTracker {
  private static instance: DebugTracker;
  private isEnabled: boolean = false;

  private constructor() {}

  static getInstance() {
    if (!DebugTracker.instance) {
      DebugTracker.instance = new DebugTracker();
    }
    return DebugTracker.instance;
  }

  enable() {
    this.isEnabled = true;
  }

  log(info: DebugInfo) {
    if (!this.isEnabled) return;

    const timestamp = new Date().toISOString();
    const debugData = {
      timestamp,
      ...info,
      stack: info.error?.stack,
    };

    // Log to console with formatting
    console.group(`🔍 Debug [${timestamp}]`);
    if (info.component) console.log('Component:', info.component);
    if (info.data) console.log('Data:', info.data);
    if (info.sql) console.log('SQL:', info.sql);
    if (info.error) {
      console.error('Error:', info.error);
      captureException(info.error);
    }
    console.groupEnd();

    // Send to server for logging
    fetch('/api/debug/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(debugData),
    }).catch(console.error);
  }

  async getPossibleFix(error: string): Promise<string> {
    try {
      const response = await fetch('/api/debug/suggest-fix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error }),
      });
      const data = await response.json();
      return data.suggestion;
    } catch (e) {
      return 'Unable to generate fix suggestion';
    }
  }
}

export const debugTracker = DebugTracker.getInstance();
