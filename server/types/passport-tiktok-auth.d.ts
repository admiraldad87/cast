declare module 'passport-tiktok-auth' {
  import { Strategy as PassportStrategy } from 'passport-strategy';
  import express from 'express';

  export interface TikTokStrategyOptions {
    clientID: string;
    clientSecret: string;
    callbackURL: string;
    scope?: string | string[];
    passReqToCallback?: true | false;
    state?: string;
    sandbox?: boolean;
  }

  export interface TikTokProfile {
    id: string;
    displayName: string;
    username: string;
    profileUrl?: string;
    photos?: Array<{ value: string }>;
    provider: 'tiktok';
    _json: any;
    _raw: string;
  }

  export type VerifyCallback = (
    err?: Error | null,
    user?: object,
    info?: object
  ) => void;

  export type VerifyFunction = (
    accessToken: string,
    refreshToken: string,
    profile: TikTokProfile,
    done: VerifyCallback
  ) => void;

  export type VerifyFunctionWithRequest = (
    req: express.Request,
    accessToken: string,
    refreshToken: string,
    profile: TikTokProfile,
    done: VerifyCallback
  ) => void;

  export class Strategy extends PassportStrategy {
    constructor(
      options: TikTokStrategyOptions,
      verify: VerifyFunction | VerifyFunctionWithRequest
    );
    authenticate(req: express.Request, options?: object): void;
    userProfile(
      accessToken: string,
      done: (err?: Error | null, profile?: TikTokProfile) => void
    ): void;
  }
}