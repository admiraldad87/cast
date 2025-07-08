import { CronJob } from 'cron';
import { WeatherAlertMonitor } from '../services/weather-alert-monitor';

let weatherAlertJob: CronJob | null = null;
let fastPollingInterval: NodeJS.Timeout | null = null;

export function startWeatherAlertJob(): void {
  if (weatherAlertJob) {
    console.log('Weather alert job is already running');
    return;
  }

  // **ULTRA-FAST POLLING**: Check every 30 seconds for critical/immediate alerts
  fastPollingInterval = setInterval(async () => {
    try {
      await WeatherAlertMonitor.checkWeatherAlertsForAllUsers();
    } catch (error) {
      console.error('Error in fast weather alert check:', error);
    }
  }, 30000); // 30 seconds = near-instantaneous

  // **BACKUP CRON**: Every 5 minutes as failsafe (more reliable than setInterval)
  weatherAlertJob = new CronJob(
    '*/5 * * * *', // Changed from 15 minutes to 5 minutes
    async () => {
      console.log('Running scheduled weather alert check (backup)...');
      try {
        await WeatherAlertMonitor.checkWeatherAlertsForAllUsers();
      } catch (error) {
        console.error('Error in scheduled weather alert check:', error);
      }
    },
    null,
    true, // Start immediately
    'America/New_York' // Timezone
  );

  console.log('🚀 ULTRA-FAST weather alert monitoring started:');
  console.log('   • Fast polling: Every 30 seconds for near-instantaneous alerts');
  console.log('   • Backup cron: Every 5 minutes as failsafe');
}

export function stopWeatherAlertJob(): void {
  if (fastPollingInterval) {
    clearInterval(fastPollingInterval);
    fastPollingInterval = null;
  }
  if (weatherAlertJob) {
    weatherAlertJob.stop();
    weatherAlertJob = null;
    WeatherAlertMonitor.clearCache();
    console.log('Weather alert monitoring job stopped');
  }
}

export function getWeatherAlertJobStatus(): { 
  running: boolean; 
  nextRun?: Date;
  fastPolling: boolean;
  pollingInterval: string;
  lastCheck?: Date;
} {
  if (!weatherAlertJob && !fastPollingInterval) {
    return { 
      running: false,
      fastPolling: false,
      pollingInterval: 'none'
    };
  }

  return {
    running: weatherAlertJob?.running || false,
    nextRun: weatherAlertJob?.nextDate() || undefined,
    fastPolling: fastPollingInterval !== null,
    pollingInterval: fastPollingInterval ? '30 seconds' : '5 minutes',
    lastCheck: new Date()
  };
}