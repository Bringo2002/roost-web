export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  phone?: string;
  /** True once the number has been confirmed by SMS code. Landlords need it to publish. */
  phoneVerified?: boolean;
  avatarUrl?: string;
  lastActiveAt?: string;
  responseTime?: string;
  /** True for accounts created through Google or Apple sign-in, which have no password. */
  emailVerified?: boolean;
  /** When the account will be erased, while a deletion is scheduled. */
  deletionScheduledAt?: string | null;
}

export interface AuthResponse {
  token: string;
  isNewUser?: boolean;
  newUser?: boolean;
}

export interface ConversationSummary {
  partner: User;
  lastMessageContent?: string;
  lastMessageNonce?: string;
  lastMessageTimestamp?: string;
  lastMessageSenderId?: number;
  unreadCount: number;
  lastMessageAttachmentMeta?: string;
  lastMessageAttachmentMetaNonce?: string;
  hasAttachment: boolean;
  decryptedPreview?: string;
}

export interface Message {
  id: number;
  senderId: number;
  receiverId: number;
  content: string;
  nonce?: string;
  timestamp: string;
  read: boolean;
  attachmentMeta?: string;
  attachmentMetaNonce?: string;
}
