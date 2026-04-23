export interface Note {
  id: number;
  telegram_message_id?: number;
  text: string;
  tags: string[];
  group_name: string;
  source: string;
  photo_file_id?: string | null;
  photo_data?: string | null;
  created_at: string;
  pinned?: boolean;
  emotion?: string | null;
}

export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  channel_post?: TelegramMessage;
}

export interface TelegramMessage {
  message_id: number;
  chat: { id: number; type: string; title?: string };
  from?: { id: number; first_name: string; username?: string };
  text?: string;
  caption?: string;
  photo?: TelegramPhotoSize[];
  date: number;
}

export interface TelegramPhotoSize {
  file_id: string;
  file_unique_id: string;
  width: number;
  height: number;
  file_size?: number;
}

export interface Settings {
  telegram_bot_token?: string;
  telegram_chat_id?: string;
  webhook_secret?: string;
  setup_secret?: string;
  app_password?: string;  // For simple auth
  theme?: 'light' | 'dark';
}
