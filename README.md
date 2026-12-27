# Sweet Home HR

تطبيق PWA لإدارة الحضور والموارد البشرية لفروع Sweet Home (Firebase Auth + Firestore).

## الملفات
- `index.html` — التطبيق كله (واجهة + منطق).
- `firebase-config.js` — **الملف الوحيد اللي تعدّله**: الصق فيه قيم Firebase.
- `firestore.rules` — قواعد الحماية. **لازم تتنشر في Firebase Console ← Firestore ← Rules.**
- `sw.js`, `manifest.webmanifest`, `icon-*.png` — تثبيت التطبيق على الموبايل.

## النشر (GitHub Pages)
1. ارفع كل الملفات في جذر مستودع GitHub.
2. Settings ← Pages ← Deploy from branch (main / root).
3. انشر `firestore.rules` في Firebase.
4. أول حساب: أنشئ مستخدمًا في Firebase Authentication، وأضف له وثيقة في `users/{uid}` فيها `role: "owner"` و`active: true` و`name`.

## المجموعات (Collections)
users, branches, attendance, leaves, permissions, tasks, achievements, ledger, attempts, audit.

## ملاحظات
- فروع بدون إحداثيات GPS بتشتغل من غير قيد موقع.
- قد يطلب Firestore فهرسًا (Index) لبعض الاستعلامات؛ الرسالة بتظهر برابط إنشائه.
