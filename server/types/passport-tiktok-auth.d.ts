declare module 'passport-tiktok-auth' {
  import { Strategy as PassportStrategy } from 'passport-strategy';
  
  export interface TikTokStrategyOptions {
    clientID: string;
    clientSecret: string;
    callbackURL: string;
    scope?: string[];
  }

  export interface TikTokProfile {
    id: string;
    username?: string;
    displayName?: string;
    profileUrl?: string;
    avatarLarger?: string;
    avatarMedium?: string;
    avatarThumb?: string;
    email?: string;
    _raw: string;
    _json: any;
  }

  export class Strategy extends PassportStrategy {
    constructor(
      options: TikTokStrategyOptions,
      verify: (
        accessToken: string,
        refreshToken: string,
        profile: TikTokProfile,
        done: (error: any, user?: any, info?: any) => void
      ) => void
    );
    
    name: string;
    authenticate(req: any, options?: any): void;
  }
}