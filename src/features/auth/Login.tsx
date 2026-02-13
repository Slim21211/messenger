import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, message } from 'antd';
import { PhoneOutlined, UserOutlined } from '@ant-design/icons';
import InputMask from 'react-input-mask';
import { useDispatch } from 'react-redux';
import { setUser } from './authSlice';
import { supabase } from '@/shared/utils/supabase';
import { getRandomColor } from '@/shared/utils/colors';
import styles from './Login.module.scss';

export const Login = () => {
  const [step, setStep] = useState<'phone' | 'name'>('phone');
  const [userId, setUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [phoneForm] = Form.useForm();
  const [nameForm] = Form.useForm();

  const handlePhoneSubmit = async (values: { phone: string }) => {
    setLoading(true);
    try {
      // Убираем всё кроме цифр
      const cleanPhone = values.phone.replace(/\D/g, '').slice(1); // без 7

      // Проверяем что номер полный (10 цифр)
      if (cleanPhone.length !== 10) {
        message.error('Введите полный номер телефона');
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('phone', cleanPhone)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        message.error('Номер телефона не найден в системе');
        return;
      }

      // Пользователь найден
      if (data.name) {
        // Уже зарегистрирован - сразу входим
        dispatch(setUser(data));
        navigate('/chats');
      } else {
        // Первый вход - просим ввести имя
        setUserId(data.id);
        setStep('name');
      }
    } catch (error: any) {
      message.error(error.message || 'Ошибка при проверке номера');
    } finally {
      setLoading(false);
    }
  };

  const handleNameSubmit = async (values: { name: string }) => {
    setLoading(true);
    try {
      // Проверяем уникальность имени
      const { data: existingUser } = await supabase
        .from('users')
        .select('id')
        .eq('name', values.name)
        .maybeSingle();

      if (existingUser) {
        message.error('Это имя уже занято');
        return;
      }

      // Обновляем пользователя
      const { data, error } = await supabase
        .from('users')
        .update({
          name: values.name,
          color: getRandomColor(),
        })
        .eq('id', userId)
        .select()
        .single();

      if (error) throw error;

      dispatch(setUser(data));
      message.success('Добро пожаловать!');
      navigate('/chats');
    } catch (error: any) {
      message.error(error.message || 'Ошибка при регистрации');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>Мессенджер</h1>

        {step === 'phone' ? (
          <Form form={phoneForm} onFinish={handlePhoneSubmit} layout="vertical">
            <Form.Item
              name="phone"
              label="Номер телефона"
              rules={[{ required: true, message: 'Введите номер телефона' }]}
            >
              <InputMask mask="+7 (999) 999-99-99">
                {(inputProps: any) => (
                  <Input
                    {...inputProps}
                    size="large"
                    prefix={<PhoneOutlined />}
                    placeholder="+7 (999) 123-45-67"
                  />
                )}
              </InputMask>
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={loading}
            >
              Продолжить
            </Button>
          </Form>
        ) : (
          <Form form={nameForm} onFinish={handleNameSubmit} layout="vertical">
            <Form.Item
              name="name"
              label="Ваше имя"
              rules={[
                { required: true, message: 'Введите ваше имя' },
                { min: 2, message: 'Минимум 2 символа' },
                { max: 50, message: 'Максимум 50 символов' },
              ]}
            >
              <Input
                size="large"
                prefix={<UserOutlined />}
                placeholder="Иван Иванов"
                autoFocus
              />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={loading}
            >
              Войти
            </Button>
          </Form>
        )}
      </div>
    </div>
  );
};
