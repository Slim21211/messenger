import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
import { supabase } from '@/shared/utils/supabase';
import type { User, Chat, Message, ChatListItem } from '@/shared/types';

interface GetChatMessagesParams {
  chatId: string;
  limit?: number;
  offset?: number;
}

interface GetChatMessagesResponse {
  messages: Message[];
  hasMore: boolean;
}

interface SendMessageParams {
  chatId: string;
  senderId: string;
  content?: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  fileType?: string;
}

interface EditMessageParams {
  messageId: string;
  content: string;
}

interface CreateChatParams {
  name?: string;
  isGroup: boolean;
  createdBy: string;
  memberIds: string[];
}

interface RenameChatParams {
  chatId: string;
  name: string;
}

interface MarkMessagesAsReadParams {
  messageIds: string[];
  userId: string;
}

interface UploadFileParams {
  file: File;
  userId: string;
}

interface UploadFileResponse {
  url: string;
  fileName: string;
  fileSize: number;
  fileType: string;
}

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fakeBaseQuery(),
  tagTypes: ['Users', 'Chats', 'Messages'],
  endpoints: (builder) => ({
    getUsers: builder.query<User[], void>({
      queryFn: async () => {
        try {
          const { data, error } = await supabase
            .from('users')
            .select('*')
            .order('name');

          if (error) throw error;
          return { data: data || [] };
        } catch (error: any) {
          return { error: { status: 'CUSTOM_ERROR', error: error.message } };
        }
      },
      providesTags: ['Users'],
    }),

    getUserChats: builder.query<ChatListItem[], string>({
      queryFn: async (userId) => {
        try {
          const { data, error } = await supabase.rpc('get_user_chats', {
            user_uuid: userId,
          });

          if (error) throw error;
          return { data: data || [] };
        } catch (error: any) {
          return { error: { status: 'CUSTOM_ERROR', error: error.message } };
        }
      },
      providesTags: ['Chats'],
    }),

    getChatMessages: builder.query<
      GetChatMessagesResponse,
      GetChatMessagesParams
    >({
      queryFn: async (params) => {
        const { chatId, limit = 50, offset = 0 } = params;
        try {
          const { data, error } = await supabase
            .from('messages')
            .select(
              `
              *,
              sender:users!messages_sender_id_fkey(id, name, color)
            `
            )
            .eq('chat_id', chatId)
            .is('deleted_at', null)
            .order('created_at', { ascending: false })
            .range(offset, offset + limit);

          if (error) throw error;

          const messages = (data || []).reverse();
          const hasMore = (data?.length || 0) === limit + 1;

          return {
            data: {
              messages: hasMore ? messages.slice(0, -1) : messages,
              hasMore,
            },
          };
        } catch (error: any) {
          return { error: { status: 'CUSTOM_ERROR', error: error.message } };
        }
      },
      providesTags: (_result, _error, params) => [
        { type: 'Messages', id: params.chatId },
      ],
    }),

    sendMessage: builder.mutation<Message, SendMessageParams>({
      queryFn: async (params) => {
        try {
          const { data, error } = await supabase
            .from('messages')
            .insert({
              chat_id: params.chatId,
              sender_id: params.senderId,
              content: params.content || null,
              file_url: params.fileUrl || null,
              file_name: params.fileName || null,
              file_size: params.fileSize || null,
              file_type: params.fileType || null,
            })
            .select()
            .single();

          if (error) throw error;
          return { data };
        } catch (error: any) {
          return { error: { status: 'CUSTOM_ERROR', error: error.message } };
        }
      },
      invalidatesTags: (_result, _error, params) => [
        { type: 'Messages', id: params.chatId },
        'Chats',
      ],
    }),

    editMessage: builder.mutation<Message, EditMessageParams>({
      queryFn: async (params) => {
        try {
          const { data, error } = await supabase
            .from('messages')
            .update({
              content: params.content,
              edited_at: new Date().toISOString(),
            })
            .eq('id', params.messageId)
            .select()
            .single();

          if (error) throw error;
          return { data };
        } catch (error: any) {
          return { error: { status: 'CUSTOM_ERROR', error: error.message } };
        }
      },
      invalidatesTags: (_result, _error, params) => [
        { type: 'Messages', id: params.messageId },
      ],
    }),

    deleteMessage: builder.mutation<void, string>({
      queryFn: async (messageId) => {
        try {
          const { error } = await supabase
            .from('messages')
            .update({
              deleted_at: new Date().toISOString(),
              content: null,
              file_url: null,
            })
            .eq('id', messageId);

          if (error) throw error;
          return { data: undefined };
        } catch (error: any) {
          return { error: { status: 'CUSTOM_ERROR', error: error.message } };
        }
      },
      invalidatesTags: ['Messages'],
    }),

    createChat: builder.mutation<Chat, CreateChatParams>({
      queryFn: async (params) => {
        try {
          const { data: chat, error: chatError } = await supabase
            .from('chats')
            .insert({
              name: params.name || null,
              is_group: params.isGroup,
              created_by: params.createdBy,
            })
            .select()
            .single();

          if (chatError) throw chatError;

          const members = params.memberIds.map((userId) => ({
            chat_id: chat.id,
            user_id: userId,
          }));

          const { error: membersError } = await supabase
            .from('chat_members')
            .insert(members);

          if (membersError) throw membersError;

          return { data: chat };
        } catch (error: any) {
          return { error: { status: 'CUSTOM_ERROR', error: error.message } };
        }
      },
      invalidatesTags: ['Chats'],
    }),

    renameChat: builder.mutation<Chat, RenameChatParams>({
      queryFn: async (params) => {
        try {
          const { data, error } = await supabase
            .from('chats')
            .update({ name: params.name })
            .eq('id', params.chatId)
            .select()
            .single();

          if (error) throw error;
          return { data };
        } catch (error: any) {
          return { error: { status: 'CUSTOM_ERROR', error: error.message } };
        }
      },
      invalidatesTags: ['Chats'],
    }),

    deleteChat: builder.mutation<void, string>({
      queryFn: async (chatId) => {
        try {
          const { error } = await supabase
            .from('chats')
            .delete()
            .eq('id', chatId);

          if (error) throw error;
          return { data: undefined };
        } catch (error: any) {
          return { error: { status: 'CUSTOM_ERROR', error: error.message } };
        }
      },
      invalidatesTags: ['Chats'],
    }),

    markMessagesAsRead: builder.mutation<void, MarkMessagesAsReadParams>({
      queryFn: async (params) => {
        try {
          const reads = params.messageIds.map((messageId) => ({
            message_id: messageId,
            user_id: params.userId,
          }));

          const { error } = await supabase
            .from('message_reads')
            .upsert(reads, { onConflict: 'message_id,user_id' });

          if (error) throw error;
          return { data: undefined };
        } catch (error: any) {
          return { error: { status: 'CUSTOM_ERROR', error: error.message } };
        }
      },
      invalidatesTags: ['Chats'], // ← ДОБАВЬ ЭТУ СТРОКУ
    }),

    uploadFile: builder.mutation<UploadFileResponse, UploadFileParams>({
      queryFn: async (params) => {
        try {
          const fileExt = params.file.name.split('.').pop();
          const fileName = `${params.userId}/${Date.now()}.${fileExt}`;

          const { error: uploadError } = await supabase.storage
            .from('chat-files')
            .upload(fileName, params.file);

          if (uploadError) throw uploadError;

          const { data: urlData } = supabase.storage
            .from('chat-files')
            .getPublicUrl(fileName);

          return {
            data: {
              url: urlData.publicUrl,
              fileName: params.file.name,
              fileSize: params.file.size,
              fileType: params.file.type,
            },
          };
        } catch (error: any) {
          return { error: { status: 'CUSTOM_ERROR', error: error.message } };
        }
      },
    }),
  }),
});

export const {
  useGetUsersQuery,
  useGetUserChatsQuery,
  useGetChatMessagesQuery,
  useSendMessageMutation,
  useEditMessageMutation,
  useDeleteMessageMutation,
  useCreateChatMutation,
  useRenameChatMutation,
  useDeleteChatMutation,
  useMarkMessagesAsReadMutation,
  useUploadFileMutation,
} = api;
