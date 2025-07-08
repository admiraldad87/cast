import { CronJob } from 'cron';
import { WeatherAlertMonitor } from '../services/weather-alert-monitor';

let weatherAlertJob: CronJob | null = null;

export function startWeatherAlertJob(): void {
  if (weatherAlertJob) {
    console.log('Weather alert job is already running');
    return;
  }

  // Run every 15 minutes: */15 * * * *
  weatherAlertJob = new CronJob(
    '*/15 * * * *',
    async () => {
      console.log('Running scheduled weather alert check...');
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

  console.log('Weather alert monitoring job started - checking every 15 minutes');
}

export function stopWeatherAlertJob(): void {
  if (weatherAlertJob) {
    weatherAlertJob.stop();
    weatherAlertJob = null;
    WeatherAlertMonitor.clearCache();
    console.log('Weather alert monitoring job stopped');
  }
}

export function getWeatherAlertJobStatus(): { running: boolean; nextRun?: Date } {
  if (!weatherAlertJob) {
    return { running: false };
  }

  return {
    running: weatherAlertJob.running,
    nextRun: weatherAlertJob.nextDate()?.toDate()
  };
}