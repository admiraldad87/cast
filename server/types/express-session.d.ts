// Extend the express-session types to include our custom properties
declare module 'express-session' {
  interface SessionData {
    returnTo?: string;
  }
}