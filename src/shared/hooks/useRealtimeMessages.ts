import { useEffect, useRef } from 'react';
import { supabase } from '@/shared/utils/supabase';
import { useDispatch } from 'react-redux';
import { api } from '@/app/api';

export const useRealtimeMessages = (chatId: string) => {
  const dispatch = useDispatch();
  const channelRef = useRef<any>(null);
  const isSubscribedRef = useRef(false);

  useEffect(() => {
    if (!chatId || isSubscribedRef.current) return;

    console.log('🔌 Connecting to chat:', chatId);

    const channel = supabase
      .channel(`chat-${chatId}`, {
        config: {
          broadcast: { self: false },
        },
      })
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `chat_id=eq.${chatId}`,
        },
        (payload) => {
          console.log('🔥 NEW MESSAGE:', payload);
          dispatch(api.util.invalidateTags([{ type: 'Messages', id: chatId }]));
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `chat_id=eq.${chatId}`,
        },
        (payload) => {
          console.log('✏️ MESSAGE UPDATED:', payload);
          dispatch(api.util.invalidateTags([{ type: 'Messages', id: chatId }]));
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'messages',
          filter: `chat_id=eq.${chatId}`,
        },
        (payload) => {
          console.log('🗑️ MESSAGE DELETED:', payload);
          dispatch(api.util.invalidateTags([{ type: 'Messages', id: chatId }]));
        }
      )
      .subscribe((status) => {
        console.log(`📡 Chat ${chatId} status:`, status);
        if (status === 'SUBSCRIBED') {
          isSubscribedRef.current = true;
          console.log('✅ Successfully connected to chat:', chatId);
        } else if (status === 'CLOSED') {
          isSubscribedRef.current = false;
        }
      });

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        console.log('🔌 Disconnecting from chat:', chatId);
        channelRef.current.unsubscribe();
        channelRef.current = null;
        isSubscribedRef.current = false;
      }
    };
  }, [chatId, dispatch]);
};
