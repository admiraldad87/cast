import { Strategy as PassportStrategy } from 'passport';
import { Request } from 'express';

declare namespace PassportTikTok {
  interface ITikTokStrategyOption {
    clientID: string;
    clientSecret: string;
    callbackURL: string;
    scope?: string[];
    passReqToCallback?: boolean;
  }

  interface ITikTokProfile {
    id: string;
    username?: string;
    displayName?: string;
    photos?: Array<{ value: string }>;
    profileUrl?: string;
    provider: 'tiktok';
    _raw: string;
    _json: any;
  }

  interface VerifyFunction {
    (accessToken: string, refreshToken: string, profile: ITikTokProfile, done: (error: any, user?: any, info?: any) => void): void;
  }

  interface VerifyFunctionWithRequest {
    (req: Request, accessToken: string, refreshToken: string, profile: ITikTokProfile, done: (error: any, user?: any, info?: any) => void): void;
  }

  class Strategy implements PassportStrategy {
    constructor(options: ITikTokStrategyOption, verify: VerifyFunction | VerifyFunctionWithRequest);
    authenticate(req: Request, options?: object): void;
    name: string;
  }
}

declare module 'passport-tiktok-auth' {
  export = PassportTikTok;
}