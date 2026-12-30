# Supabase 配置步骤（真实邮箱不进仓库）

## 1. 建项目

1. 打开 https://supabase.com ，登录（可用 GitHub 或邮箱），新建一个 project。
2. 记下两个值（在 Project Settings → API）：
   - **Project URL**：`https://xxxx.supabase.co`
   - **anon public key**：`eyJ...`（`service_role` 不要动）

## 2. 建表与策略

在 Supabase 控制台 **SQL Editor** 打开并执行：

```
supabase/migrations/0001_init.sql
```

（会创建 allowlist、photos、notes、wishes、future_plans、drawings 表、RLS、Storage 桶、realtime。）

## 3. 写入两个真实邮箱（只在控制台，绝不写进仓库）

在 SQL Editor 执行（替换为你的两个真实邮箱）：

```sql
insert into public.allowlist(email)
values ('EMAIL_A@example.com'), ('EMAIL_B@example.com');
```

## 4. Auth 设置

- Authentication → Providers → **Email** 打开。
- 关闭「Confirm email」或保留（magic link 登录即可）。
- Authentication → URL Configuration → **Site URL** 填你的 GitHub Pages 地址（部署后），本地调试可填 `http://127.0.0.1:8789`。

## 5. 前端接入

把 `src/config/supabase.js` 里的占位填成真实值：

```js
window.__SUPABASE_CONFIG__ = {
  url: 'https://xxxx.supabase.co',
  anonKey: 'eyJ...'
};
```

## 注意

- `anonKey` 是公开的，可进前端；`service_role` 只放控制台。
- 真实邮箱只出现在第 3 步的 SQL Editor 里，不要提交到 GitHub。
