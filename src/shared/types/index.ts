export interface User {
  id: string;
  phone: string;
  name: string;
  color: string;
  created_at: string;
}

export interface Chat {
  id: string;
  name: string | null;
  is_group: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ChatMember {
  id: string;
  chat_id: string;
  user_id: string;
  joined_at: string;
}

export interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  content: string | null;
  file_url: string | null;
  file_name: string | null;
  file_size: number | null;
  file_type: string | null;
  created_at: string;
  edited_at: string | null;
  deleted_at: string | null;
  sender?: User;
}

export interface MessageRead {
  id: string;
  message_id: string;
  user_id: string;
  read_at: string;
}

export interface ChatListItem {
  chat_id: string;
  chat_name: string;
  is_group: boolean;
  last_message: string | null;
  last_message_time: string | null;
  unread_count: number;
  members?: User[];
}

export interface TypingIndicator {
  chat_id: string;
  user_id: string;
  user_name: string;
}
