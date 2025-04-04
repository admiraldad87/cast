declare module 'passport-tiktok-auth' {
  import { Strategy as PassportStrategy } from 'passport-strategy';
  import { Request } from 'express';

  export interface StrategyOptions {
    clientID: string;
    clientSecret: string;
    callbackURL: string;
    passReqToCallback?: boolean;
    scope?: string | string[];
  }

  export interface VerifyCallback {
    (error: any, user?: any, info?: any): void;
  }

  export interface VerifyFunction {
    (accessToken: string, refreshToken: string, profile: Profile, done: VerifyCallback): void;
  }

  export interface VerifyFunctionWithRequest {
    (req: Request, accessToken: string, refreshToken: string, profile: Profile, done: VerifyCallback): void;
  }

  export class Strategy extends PassportStrategy {
    constructor(options: StrategyOptions, verify: VerifyFunction | VerifyFunctionWithRequest);
    name: string;
    authenticate(req: Request, options?: any): void;
  }

  export interface Profile {
    id: string;
    displayName?: string;
    username?: string;
    photos?: Array<{ value: string }>;
    emails?: Array<{ value: string }>;
    _raw: string;
    _json: any;
  }
}