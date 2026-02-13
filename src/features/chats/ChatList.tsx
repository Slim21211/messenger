import { useNavigate } from 'react-router-dom';
import { List, Avatar, Badge, Button, Empty, Spin } from 'antd';
import {
  PlusOutlined,
  UsergroupAddOutlined,
  LogoutOutlined,
  DownloadOutlined,
} from '@ant-design/icons';
import { useAuth } from '@/shared/hooks/useAuth';
import { useGetUserChatsQuery } from '@/app/api';
import { formatChatListTime } from '@/shared/utils/formatTime';
import { usePWA } from '@/shared/hooks/usePWA';
import { useDispatch } from 'react-redux';
import { logout } from '@/features/auth/authSlice';
import type { ChatListItem } from '@/shared/types';
import styles from './ChatList.module.scss';
import { useRealtimeChats } from '@/shared/hooks/useRealtimeChats';

export const ChatList = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useAuth();
  const { isInstallable, installPWA } = usePWA();

  const { data: chats, isLoading } = useGetUserChatsQuery(user?.id || '', {
    skip: !user?.id,
  });

  useRealtimeChats(user?.id || '');

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Чаты</h1>
        <div className={styles.actions}>
          {isInstallable && (
            <Button
              type="text"
              icon={<DownloadOutlined />}
              onClick={installPWA}
              className={styles.installBtn}
            >
              Установить
            </Button>
          )}
          <Button
            type="text"
            icon={<LogoutOutlined />}
            onClick={handleLogout}
            danger
          />
        </div>
      </div>

      <div className={styles.createButtons}>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => navigate('/create-chat')}
          block
        >
          Новый чат
        </Button>
        <Button
          icon={<UsergroupAddOutlined />}
          onClick={() => navigate('/create-chat?group=true')}
          block
        >
          Групповой чат
        </Button>
      </div>

      {!chats || chats.length === 0 ? (
        <Empty
          description="Нет чатов"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          className={styles.empty}
        />
      ) : (
        <List
          className={styles.list}
          dataSource={chats}
          renderItem={(chat: ChatListItem) => (
            <List.Item
              className={styles.chatItem}
              onClick={() => navigate(`/chat/${chat.chat_id}`)}
            >
              <List.Item.Meta
                avatar={
                  <Badge count={chat.unread_count} offset={[-5, 5]}>
                    <Avatar size={48} style={{ backgroundColor: '#1890ff' }}>
                      {chat.chat_name?.charAt(0).toUpperCase()}
                    </Avatar>
                  </Badge>
                }
                title={
                  <div className={styles.chatTitle}>
                    <span className={styles.chatName}>{chat.chat_name}</span>
                    <span className={styles.chatTime}>
                      {formatChatListTime(chat.last_message_time)}
                    </span>
                  </div>
                }
                description={
                  <div className={styles.lastMessage}>
                    {chat.last_message || 'Нет сообщений'}
                  </div>
                }
              />
            </List.Item>
          )}
        />
      )}
    </div>
  );
};
