import { authClient } from '@/lib/auth-client';

export const useCurrentUser = () => {
  const { data: session, error } = authClient.useSession();
  // console.log('useCurrentUser, session:', session);
  if (error) {
    // 未登录时也可能有 error，避免刷屏；仅在开发环境且为“有内容”的错误时打印
    if (process.env.NODE_ENV === 'development' && error && typeof error === 'object' && Object.keys(error).length > 0) {
      console.warn('useCurrentUser, error:', error);
    }
    return null;
  }
  return session?.user;
};
