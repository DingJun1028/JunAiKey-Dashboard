-- 通知：開放登入使用者讀取「自己的」通知，讓前端 Realtime 訂閱能收到 events。
-- Realtime postgres_changes 同樣受 RLS 管轄；原表全拒預設下前端收不到任何通知。
-- 寫入仍僅由 service_role（後端／排程）執行，前端不可新增或修改通知。
-- 回滾：drop policy if exists notifications_select_own on public.notifications;
drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own on public.notifications
  for select to authenticated
  using (auth.uid() = user_id);
