import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { List, Avatar, Checkbox, Button, Input, message, Spin } from 'antd';
import { ArrowLeftOutlined, SearchOutlined } from '@ant-design/icons';
import { useAuth } from '@/shared/hooks/useAuth';
import { useGetUsersQuery, useCreateChatMutation } from '@/app/api';
import type { User } from '@/shared/types';
import styles from './CreateChat.module.scss';

export const CreateChat = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isGroup = searchParams.get('group') === 'true';
  const { user } = useAuth();

  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const { data: users, isLoading } = useGetUsersQuery();
  const [createChat, { isLoading: isCreating }] = useCreateChatMutation();

  // Фильтруем только зарегистрированных пользователей (с именем и цветом)
  const filteredUsers = users
    ?.filter((u: User) => u.id !== user?.id)
    ?.filter((u: User) => u.name && u.color) // ← ДОБАВИЛИ ФИЛЬТР
    ?.filter((u: User) =>
      u.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const handleToggleUser = (userId: string) => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleCreateChat = async () => {
    if (!user) return;

    if (selectedUsers.length === 0) {
      message.warning('Выберите хотя бы одного пользователя');
      return;
    }

    if (isGroup && !groupName.trim()) {
      message.warning('Введите название группового чата');
      return;
    }

    try {
      const memberIds = [...selectedUsers, user.id];

      const result = await createChat({
        name: isGroup ? groupName : undefined,
        isGroup,
        createdBy: user.id,
        memberIds,
      }).unwrap();

      message.success('Чат создан!');
      navigate(`/chat/${result.id}`);
    } catch (error: any) {
      message.error(error.message || 'Ошибка при создании чата');
    }
  };

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <Spin size="large" />
      </div>
    );
  }

  // Проверка на отсутствие доступных пользователей
  if (!filteredUsers || filteredUsers.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate(-1)}
          />
          <h1 className={styles.title}>
            {isGroup ? 'Новый групповой чат' : 'Новый чат'}
          </h1>
        </div>
        <div className={styles.emptyState}>
          <p>Нет доступных пользователей для создания чата</p>
          <p style={{ fontSize: '14px', color: '#8c8c8c', marginTop: '8px' }}>
            Попросите администратора добавить пользователей или дождитесь их
            регистрации
          </p>
          <Button
            type="primary"
            onClick={() => navigate('/chats')}
            style={{ marginTop: '16px' }}
          >
            Вернуться к чатам
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate(-1)}
        />
        <h1 className={styles.title}>
          {isGroup ? 'Новый групповой чат' : 'Новый чат'}
        </h1>
      </div>

      {isGroup && (
        <div className={styles.groupNameSection}>
          <Input
            size="large"
            placeholder="Название группы"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            maxLength={50}
          />
        </div>
      )}

      <div className={styles.searchSection}>
        <Input
          size="large"
          placeholder="Поиск пользователей"
          prefix={<SearchOutlined />}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className={styles.selectedCount}>
        Выбрано: {selectedUsers.length}
      </div>

      <List
        className={styles.list}
        dataSource={filteredUsers}
        renderItem={(u: User) => {
          const isSelected = selectedUsers.includes(u.id);
          return (
            <List.Item
              className={styles.userItem}
              onClick={() => handleToggleUser(u.id)}
            >
              <div className={styles.userInfo}>
                <Avatar size={40} style={{ backgroundColor: u.color }}>
                  {u.name.charAt(0).toUpperCase()}
                </Avatar>
                <span className={styles.userName}>{u.name}</span>
              </div>
              <Checkbox checked={isSelected} />
            </List.Item>
          );
        }}
      />

      <div className={styles.footer}>
        <Button
          type="primary"
          size="large"
          block
          onClick={handleCreateChat}
          loading={isCreating}
          disabled={selectedUsers.length === 0}
        >
          Создать чат
        </Button>
      </div>
    </div>
  );
};
