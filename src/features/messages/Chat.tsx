import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Button,
  Spin,
  Modal,
  Input,
  Dropdown,
  message as antMessage,
} from 'antd';
import type { MenuProps } from 'antd';
import {
  ArrowLeftOutlined,
  MoreOutlined,
  EditOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import { useAuth } from '@/shared/hooks/useAuth';
import { useRealtimeMessages } from '@/shared/hooks/useRealtimeMessages';
import { useTypingIndicator } from '@/shared/hooks/useTypingIndicator';
import {
  useGetChatMessagesQuery,
  useSendMessageMutation,
  useDeleteChatMutation,
  useRenameChatMutation,
  useMarkMessagesAsReadMutation,
} from '@/app/api';
import { supabase } from '@/shared/utils/supabase';
import {
  showNotification,
  requestNotificationPermission,
} from '@/shared/utils/notifications';
import { MessageBubble } from './MessageBubble';
import { MessageInput } from './MessageInput';
import { TypingIndicator } from './TypingIndicator';
import type { User, Chat as ChatTypes } from '@/shared/types';
import styles from './Chat.module.scss';

export const Chat = () => {
  const { chatId } = useParams<{ chatId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const prevMessagesLength = useRef(0);

  const [offset, setOffset] = useState(0);
  const [allMessages, setAllMessages] = useState<any[]>([]);
  const [chatInfo, setChatInfo] = useState<ChatTypes | null>(null);
  const [chatName, setChatName] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [newChatName, setNewChatName] = useState('');

  const { data, isLoading, refetch } = useGetChatMessagesQuery({
    chatId: chatId!,
    limit: 50,
    offset,
  });

  const [sendMessage] = useSendMessageMutation();
  const [deleteChat] = useDeleteChatMutation();
  const [renameChat] = useRenameChatMutation();
  const [markAsRead] = useMarkMessagesAsReadMutation();

  useRealtimeMessages(chatId!);

  const { typingUsers, sendTypingIndicator } = useTypingIndicator(
    chatId!,
    user?.id!,
    user?.name!
  );

  // Запрашиваем разрешение на уведомления при монтировании
  useEffect(() => {
    requestNotificationPermission();
  }, []);

  // Загрузка информации о чате
  useEffect(() => {
    const loadChatInfo = async () => {
      try {
        const { data: chat } = await supabase
          .from('chats')
          .select('*')
          .eq('id', chatId)
          .single();

        if (chat) {
          setChatInfo(chat);

          const { data: members } = await supabase
            .from('chat_members')
            .select(
              `
              user_id,
              users (*)
            `
            )
            .eq('chat_id', chatId);

          if (members) {
            const usersList = members.map((m: any) => m.users).filter(Boolean);

            if (chat.is_group) {
              setChatName(chat.name || 'Групповой чат');
            } else {
              const otherUser = usersList.find((u: User) => u.id !== user?.id);
              setChatName(otherUser?.name || 'Чат');
            }
          }
        }
      } catch (error) {
        console.error('Error loading chat info:', error);
      }
    };

    if (chatId && user) {
      loadChatInfo();
    }
  }, [chatId, user]);

  useEffect(() => {
    if (data?.messages) {
      setAllMessages((prev) => {
        const newMessages = data.messages.filter(
          (msg) => !prev.some((m) => m.id === msg.id)
        );

        // Показываем уведомление для новых сообщений от других пользователей
        if (newMessages.length > 0 && prev.length > 0 && document.hidden) {
          newMessages.forEach((msg) => {
            if (msg.sender_id !== user?.id) {
              const sender = Array.isArray(msg.sender)
                ? msg.sender[0]
                : msg.sender;
              const senderName = sender?.name || 'Пользователь';

              showNotification(`${senderName} (${chatName})`, {
                body: msg.content || '📎 Медиафайл',
                tag: msg.id,
              });
            }
          });
        }

        return offset === 0 ? data.messages : [...newMessages, ...prev];
      });
    }
  }, [data, offset, user, chatName]);

  useEffect(() => {
    if (allMessages.length > prevMessagesLength.current) {
      scrollToBottom();
    }
    prevMessagesLength.current = allMessages.length;
  }, [allMessages.length]);

  useEffect(() => {
    if (allMessages.length > 0 && user) {
      const unreadMessages = allMessages
        .filter((msg) => msg.sender_id !== user.id)
        .map((msg) => msg.id);

      if (unreadMessages.length > 0) {
        markAsRead({ messageIds: unreadMessages, userId: user.id });
      }
    }
  }, [allMessages, user, markAsRead]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleScroll = () => {
    const container = messagesContainerRef.current;
    if (!container) return;

    if (container.scrollTop === 0 && data?.hasMore) {
      setOffset((prev) => prev + 50);
    }
  };

  const handleSend = async (
    content?: string,
    fileData?: {
      url: string;
      fileName: string;
      fileSize: number;
      fileType: string;
    }
  ) => {
    if (!user) return;

    try {
      await sendMessage({
        chatId: chatId!,
        senderId: user.id,
        content,
        fileUrl: fileData?.url,
        fileName: fileData?.fileName,
        fileSize: fileData?.fileSize,
        fileType: fileData?.fileType,
      }).unwrap();

      setTimeout(() => refetch(), 500);
    } catch (error: any) {
      antMessage.error('Ошибка при отправке сообщения');
    }
  };

  const handleDeleteChat = () => {
    Modal.confirm({
      title: 'Удалить чат?',
      content: 'Все сообщения будут удалены. Это действие нельзя отменить.',
      okText: 'Удалить',
      okType: 'danger',
      cancelText: 'Отмена',
      onOk: async () => {
        try {
          await deleteChat(chatId!).unwrap();
          antMessage.success('Чат удалён');
          navigate('/chats');
        } catch (error: any) {
          antMessage.error('Ошибка при удалении чата');
        }
      },
    });
  };

  const handleRename = async () => {
    if (!newChatName.trim()) {
      antMessage.warning('Введите название');
      return;
    }

    try {
      await renameChat({
        chatId: chatId!,
        name: newChatName,
      }).unwrap();
      setChatName(newChatName);
      setIsRenaming(false);
      antMessage.success('Название изменено');
    } catch (error: any) {
      antMessage.error('Ошибка при переименовании');
    }
  };

  const menuItems: MenuProps['items'] = chatInfo?.is_group
    ? [
        {
          key: 'rename',
          label: 'Переименовать',
          icon: <EditOutlined />,
          onClick: () => {
            setNewChatName(chatName);
            setIsRenaming(true);
          },
        },
        {
          key: 'delete',
          label: 'Удалить чат',
          icon: <DeleteOutlined />,
          danger: true,
          onClick: handleDeleteChat,
        },
      ]
    : [
        {
          key: 'delete',
          label: 'Удалить чат',
          icon: <DeleteOutlined />,
          danger: true,
          onClick: handleDeleteChat,
        },
      ];

  if (isLoading && offset === 0) {
    return (
      <div className={styles.loading}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/chats')}
        />
        <h1 className={styles.title}>{chatName}</h1>
        <Dropdown menu={{ items: menuItems }} trigger={['click']}>
          <Button type="text" icon={<MoreOutlined />} />
        </Dropdown>
      </div>

      <div
        ref={messagesContainerRef}
        className={styles.messages}
        onScroll={handleScroll}
      >
        {isLoading && offset > 0 && (
          <div className={styles.loadingMore}>
            <Spin />
          </div>
        )}

        {allMessages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}

        <TypingIndicator users={typingUsers} />

        <div ref={messagesEndRef} />
      </div>

      <MessageInput
        onSend={handleSend}
        onTyping={sendTypingIndicator}
        userId={user?.id!}
      />

      <Modal
        title="Переименовать чат"
        open={isRenaming}
        onOk={handleRename}
        onCancel={() => setIsRenaming(false)}
        okText="Сохранить"
        cancelText="Отмена"
      >
        <Input
          value={newChatName}
          onChange={(e) => setNewChatName(e.target.value)}
          placeholder="Название чата"
          maxLength={50}
          onPressEnter={handleRename}
        />
      </Modal>
    </div>
  );
};
