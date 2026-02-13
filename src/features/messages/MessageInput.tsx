import { useState, useRef, KeyboardEvent, ClipboardEvent } from 'react';
import { Input, Button, Upload, message } from 'antd';
import {
  SendOutlined,
  PaperClipOutlined,
  CloseOutlined,
} from '@ant-design/icons';
import type { UploadFile } from 'antd';
import { useUploadFileMutation } from '@/app/api';
import styles from './MessageInput.module.scss';

interface MessageInputProps {
  onSend: (
    content?: string,
    fileData?: {
      url: string;
      fileName: string;
      fileSize: number;
      fileType: string;
    }
  ) => void;
  onTyping: () => void;
  userId: string;
}

export const MessageInput = ({
  onSend,
  onTyping,
  userId,
}: MessageInputProps) => {
  const [content, setContent] = useState('');
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const inputRef = useRef<any>(null);
  const [uploadFile, { isLoading: isUploading }] = useUploadFileMutation();

  const handleSend = async () => {
    if (!content.trim() && fileList.length === 0) return;

    let fileData;

    if (fileList.length > 0) {
      const file = fileList[0].originFileObj;
      if (!file) return;

      try {
        fileData = await uploadFile({ file, userId }).unwrap();
      } catch (error: any) {
        message.error('Ошибка при загрузке файла');
        return;
      }
    }

    onSend(content.trim() || undefined, fileData);
    setContent('');
    setFileList([]);
    setPreviewImage(null);
    inputRef.current?.focus();
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handlePaste = async (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData.items;

    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        e.preventDefault();
        const blob = items[i].getAsFile();
        if (!blob) continue;

        // Создаём preview
        const reader = new FileReader();
        reader.onload = (event) => {
          setPreviewImage(event.target?.result as string);
        };
        reader.readAsDataURL(blob);

        const file = new File([blob], `paste-${Date.now()}.png`, {
          type: blob.type,
        });

        setFileList([
          {
            uid: file.name,
            name: file.name,
            status: 'done',
            originFileObj: file,
          } as UploadFile,
        ]);

        break;
      }
    }
  };

  const beforeUpload = (file: File) => {
    const isLt5M = file.size / 1024 / 1024 < 5;

    if (!isLt5M) {
      message.error('Файл должен быть меньше 5МБ');
      return Upload.LIST_IGNORE;
    }

    // Если это изображение - создаём preview
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }

    setFileList([
      {
        uid: file.name,
        name: file.name,
        status: 'done',
        originFileObj: file,
      } as UploadFile,
    ]);

    return false;
  };

  const handleRemoveFile = () => {
    setFileList([]);
    setPreviewImage(null);
  };

  return (
    <div className={styles.container}>
      {fileList.length > 0 && (
        <div className={styles.filePreview}>
          {previewImage ? (
            <div className={styles.imagePreview}>
              <img src={previewImage} alt="Preview" />
              <Button
                type="text"
                size="small"
                icon={<CloseOutlined />}
                onClick={handleRemoveFile}
                className={styles.removeButton}
              />
            </div>
          ) : (
            <div className={styles.fileInfo}>
              <span>{fileList[0].name}</span>
              <Button type="text" size="small" onClick={handleRemoveFile}>
                ✕
              </Button>
            </div>
          )}
        </div>
      )}

      <div className={styles.inputContainer}>
        <Upload
          fileList={fileList}
          beforeUpload={beforeUpload}
          showUploadList={false}
          maxCount={1}
        >
          <Button
            type="text"
            icon={<PaperClipOutlined />}
            className={styles.attachButton}
          />
        </Upload>

        <Input.TextArea
          ref={inputRef}
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            onTyping();
          }}
          onKeyPress={handleKeyPress}
          onPaste={handlePaste}
          placeholder="Введите сообщение..."
          autoSize={{ minRows: 1, maxRows: 6 }}
          className={styles.input}
        />

        <Button
          type="primary"
          icon={<SendOutlined />}
          onClick={handleSend}
          loading={isUploading}
          disabled={!content.trim() && fileList.length === 0}
          className={styles.sendButton}
        />
      </div>
    </div>
  );
};
