import { createClient } from '@supabase/supabase-js';

// 服务端客户端：使用 service_role（sb_secret_）密钥，绕过 RLS 直接读写 Storage
export const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  { auth: { persistSession: false } }
);

export const storageBucket = process.env.SUPABASE_BUCKET || 'uploads';
