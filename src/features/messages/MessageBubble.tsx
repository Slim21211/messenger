import { useState } from 'react';
import { Dropdown, Modal, Input, message as antMessage } from 'antd';
import type { MenuProps } from 'antd';
import {
  EditOutlined,
  DeleteOutlined,
  DownloadOutlined,
  CheckOutlined,
  MoreOutlined,
} from '@ant-design/icons';
import { useAuth } from '@/shared/hooks/useAuth';
import { useEditMessageMutation, useDeleteMessageMutation } from '@/app/api';
import { formatMessageTime } from '@/shared/utils/formatTime';
import type { Message } from '@/shared/types';
import styles from './MessageBubble.module.scss';

interface MessageBubbleProps {
  message: Message;
}

export const MessageBubble = ({ message }: MessageBubbleProps) => {
  const { user } = useAuth();
  const [editMessage] = useEditMessageMutation();
  const [deleteMessage] = useDeleteMessageMutation();

  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content || '');

  const isOwn = message.sender_id === user?.id;

  // Исправляем получение данных отправителя
  const sender = Array.isArray(message.sender)
    ? message.sender[0]
    : message.sender;
  const senderName = sender?.name || 'Неизвестный';
  const senderColor = sender?.color || '#3b82f6';

  const handleEdit = async () => {
    if (!editContent.trim()) {
      antMessage.warning('Сообщение не может быть пустым');
      return;
    }

    try {
      await editMessage({
        messageId: message.id,
        content: editContent,
      }).unwrap();
      setIsEditing(false);
      antMessage.success('Сообщение изменено');
    } catch (error: any) {
      antMessage.error('Ошибка при редактировании');
    }
  };

  const handleDelete = () => {
    Modal.confirm({
      title: 'Удалить сообщение?',
      content: 'Это действие нельзя отменить',
      okText: 'Удалить',
      okType: 'danger',
      cancelText: 'Отмена',
      onOk: async () => {
        try {
          await deleteMessage(message.id).unwrap();
          antMessage.success('Сообщение удалено');
        } catch (error: any) {
          antMessage.error('Ошибка при удалении');
        }
      },
    });
  };

  const menuItems: MenuProps['items'] = [
    {
      key: 'edit',
      label: 'Редактировать',
      icon: <EditOutlined />,
      onClick: () => setIsEditing(true),
    },
    {
      key: 'delete',
      label: 'Удалить',
      icon: <DeleteOutlined />,
      danger: true,
      onClick: handleDelete,
    },
  ];

  const renderFile = () => {
    if (!message.file_url) return null;

    const isImage = message.file_type?.startsWith('image/');

    return (
      <div className={styles.fileContainer}>
        {isImage ? (
          <img
            src={message.file_url}
            alt={message.file_name || 'Изображение'}
            className={styles.image}
            onClick={() => window.open(message.file_url!, '_blank')}
          />
        ) : (
          <a
            href={message.file_url}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.fileLink}
          >
            <DownloadOutlined />
            <span>{message.file_name}</span>
            <span className={styles.fileSize}>
              ({((message.file_size || 0) / 1024).toFixed(1)} КБ)
            </span>
          </a>
        )}
      </div>
    );
  };

  if (message.deleted_at) {
    return (
      <div className={`${styles.bubble} ${isOwn ? styles.own : ''}`}>
        <div className={styles.deletedMessage}>
          <i>Сообщение удалено</i>
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.bubble} ${isOwn ? styles.own : ''}`}>
      {!isOwn && <div className={styles.senderName}>{senderName}</div>}

      <div
        className={styles.content}
        style={{
          backgroundColor: isOwn ? '#1890ff' : senderColor,
        }}
      >
        {isEditing ? (
          <div className={styles.editContainer}>
            <Input.TextArea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              autoSize={{ minRows: 1, maxRows: 6 }}
              className={styles.editInput}
              onPressEnter={(e) => {
                if (!e.shiftKey) {
                  e.preventDefault();
                  handleEdit();
                }
              }}
            />
            <div className={styles.editActions}>
              <button onClick={() => setIsEditing(false)}>Отмена</button>
              <button onClick={handleEdit}>Сохранить</button>
            </div>
          </div>
        ) : (
          <>
            {renderFile()}
            {message.content && (
              <div className={styles.text}>{message.content}</div>
            )}
          </>
        )}

        <div className={styles.footer}>
          <span className={styles.time}>
            {formatMessageTime(message.created_at)}
          </span>
          {message.edited_at && <span className={styles.edited}>(изм.)</span>}
          {isOwn && (
            <>
              <CheckOutlined className={styles.checkIcon} />
              {!isEditing && (
                <Dropdown menu={{ items: menuItems }} trigger={['click']}>
                  <MoreOutlined className={styles.moreIcon} />
                </Dropdown>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
