# TourismTec Workspace

تطبيق سطح مكتب عربي مشترك لإدارة مهام شركة TourismTec، مبني بـ Rust وTauri وReact وSupabase.

## التشغيل السريع

```powershell
Set-Location "C:\Users\حساب زياد\Downloads\tourismtec program"
$env:Path="$env:ProgramFiles\nodejs;$env:USERPROFILE\.cargo\bin;$env:Path"
npm.cmd install
npm.cmd run tauri:dev
```

## إعداد قاعدة البيانات

افتح Supabase SQL Editor نفذ ملف `supabase/migrations.sql`. سيضيف جدول المهام ويتيح المزامنة الفورية لجميع المستخدمين.

بيانات Supabase موجودة في ملف `.env` ولا يحتوي المفتاح على صلاحيات إدارية.

## حساب الدخول

- اكتب اسم المستخدم.
- الرمز السري: `208198`.

## ملفات التثبيت

بعد اكتمال البناء توجد ملفات التثبيت في:

```text
src-tauri\target\release\bundle\
```

- Windows: ملف MSI وNSIS عند اكتمال بناء ويندوز.
- macOS: يعمل المشروع نفسه على macOS بعد استخدام Mac لإنتاج ملف `.dmg` عبر `npm run tauri:build`.
