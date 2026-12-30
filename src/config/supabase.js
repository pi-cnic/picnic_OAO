/*
 * Supabase 配置占位。
 * 真实 url / anonKey 由部署前填入；anon key 是公开的，service_role key 永不进前端。
 * 未填写时应用自动回退到 localStorage mock（本地演示模式）。
 */
window.__SUPABASE_CONFIG__ = {
  url: 'https://zpgytbttepzrzznpiwpc.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpwZ3l0YnR0ZXB6cnp6bnBpd3BjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg2Mjk5NzIsImV4cCI6MjExNDIwNTk3Mn0.X2JTWjg2jX7k1ehC7DpgUoPeDosivW3gg7hx9IGadRg'
};
