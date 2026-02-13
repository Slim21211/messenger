import { format, isToday, isYesterday } from 'date-fns';
import { ru } from 'date-fns/locale';

export const formatMessageTime = (date: string | Date): string => {
  const messageDate = typeof date === 'string' ? new Date(date) : date;

  if (isToday(messageDate)) {
    return format(messageDate, 'HH:mm');
  }

  if (isYesterday(messageDate)) {
    return `Вчера ${format(messageDate, 'HH:mm')}`;
  }

  return format(messageDate, 'dd.MM.yyyy HH:mm', { locale: ru });
};

export const formatChatListTime = (date: string | Date | null): string => {
  if (!date) return '';

  const messageDate = typeof date === 'string' ? new Date(date) : date;

  if (isToday(messageDate)) {
    return format(messageDate, 'HH:mm');
  }

  if (isYesterday(messageDate)) {
    return 'Вчера';
  }

  return format(messageDate, 'dd.MM', { locale: ru });
};
