# إنشاء ملف تثبيت macOS

لا يمكن إصدار حزمة macOS `.dmg` من Windows لأنها تحتاج نظام macOS وأدوات Apple للتوقيع والبناء.

الطريقة الأسرع:

1. أرسل مجلد المشروع إلى جهاز Mac.
2. انقر نقراً مزدوجاً على [Install-TourismTec.command](<./Install-TourismTec.command>).
3. عند ظهور طلب الطرفية، اسمح بتشغيله.
4. سيثبت Node.js وRust عند الحاجة، ويجري بناء برنامج macOS ويعرضه للتثبيت.

يمكن أيضاً رفع المشروع إلى GitHub وتشغيل سير العمل الموجود في `.github/workflows/build.yml` لبناء كل من Windows وmacOS تلقائياً.
