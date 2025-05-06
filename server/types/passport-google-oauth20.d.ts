declare module 'passport-google-oauth20' {
  import { Strategy as PassportStrategy } from 'passport';
  
  export interface StrategyOptions {
    clientID: string;
    clientSecret: string;
    callbackURL: string;
    scope?: string[];
    prompt?: string;
    accessType?: string;
    includeGrantedScopes?: boolean;
    hd?: string;
    passReqToCallback?: boolean;
  }
  
  export interface VerifyCallback {
    (error: any, user?: any, info?: any): void;
  }
  
  export interface VerifyFunction {
    (req: any, accessToken: string, refreshToken: string, profile: any, done: VerifyCallback): void;
  }
  
  export class Strategy extends PassportStrategy {
    constructor(options: StrategyOptions, verify: VerifyFunction);
  }
}