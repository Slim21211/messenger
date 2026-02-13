import { useEffect } from 'react';
import { supabase } from '@/shared/utils/supabase';
import { useDispatch } from 'react-redux';
import { api } from '@/app/api';

export const useRealtimeChats = (userId: string) => {
  const dispatch = useDispatch();

  useEffect(() => {
    if (!userId) return;

    console.log('Setting up realtime for chats, user:', userId);

    // Подписываемся на изменения в messages (новые сообщения в любом чате)
    const messagesChannel = supabase
      .channel('all-messages')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
        },
        (payload) => {
          console.log('Message event in any chat:', payload);
          // Обновляем список чатов
          dispatch(api.util.invalidateTags(['Chats']));
        }
      )
      .subscribe((status) => {
        console.log('Chats realtime status:', status);
      });

    // Подписываемся на изменения в chats (переименование, удаление)
    const chatsChannel = supabase
      .channel('all-chats')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chats',
        },
        (payload) => {
          console.log('Chat updated:', payload);
          dispatch(api.util.invalidateTags(['Chats']));
        }
      )
      .subscribe();

    return () => {
      console.log('Cleaning up chats realtime');
      supabase.removeChannel(messagesChannel);
      supabase.removeChannel(chatsChannel);
    };
  }, [userId, dispatch]);
};
