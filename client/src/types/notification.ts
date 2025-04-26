/**
 * Common types for notifications across the application
 */
export interface Notification {
  id: number;
  type: NotificationType;
  message: string;
  isRead: boolean;
  metadata: any;
  createdAt: string;
}

export type NotificationType = 
  | "collection_follow" 
  | "bass_coins" 
  | "system" 
  | "creator_follow"
  | "creator_verification"
  | "achievement"
  | "creek_update"
  | "creek_favorite"
  | "creek_favorite_added"
  | "creek_updated";