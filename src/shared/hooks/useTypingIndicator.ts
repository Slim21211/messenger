import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/shared/utils/supabase';
import { TypingIndicator } from '@/shared/types';

export const useTypingIndicator = (
  chatId: string,
  userId: string,
  userName: string
) => {
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  let typingTimeout: NodeJS.Timeout;

  // Отправка события "печатает"
  const sendTypingIndicator = useCallback(() => {
    const channel = supabase.channel(`typing:${chatId}`);

    channel.send({
      type: 'broadcast',
      event: 'typing',
      payload: { user_id: userId, user_name: userName },
    });

    // Очищаем предыдущий таймаут
    if (typingTimeout) clearTimeout(typingTimeout);

    // Через 3 секунды перестаём показывать "печатает"
    typingTimeout = setTimeout(() => {
      channel.send({
        type: 'broadcast',
        event: 'stop_typing',
        payload: { user_id: userId },
      });
    }, 3000);
  }, [chatId, userId, userName]);

  // Подписка на события "печатает"
  useEffect(() => {
    const channel = supabase
      .channel(`typing:${chatId}`)
      .on(
        'broadcast',
        { event: 'typing' },
        ({ payload }: { payload: TypingIndicator }) => {
          if (payload.user_id !== userId) {
            setTypingUsers((prev) => {
              if (!prev.includes(payload.user_name)) {
                return [...prev, payload.user_name];
              }
              return prev;
            });

            // Убираем пользователя через 3 секунды
            setTimeout(() => {
              setTypingUsers((prev) =>
                prev.filter((name) => name !== payload.user_name)
              );
            }, 3000);
          }
        }
      )
      .on(
        'broadcast',
        { event: 'stop_typing' },
        ({ payload }: { payload: { user_id: string } }) => {
          setTypingUsers((prev) =>
            prev.filter((name) => name !== payload.user_id)
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      if (typingTimeout) clearTimeout(typingTimeout);
    };
  }, [chatId, userId]);

  return {
    typingUsers,
    sendTypingIndicator,
  };
};
