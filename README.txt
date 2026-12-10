PetCare - ملفات الموقع / التطبيق (PWA)

ارفع كل الملفات دي مع بعض في نفس المكان (جذر الـ repository على GitHub Pages):
index.html, manifest.json, sw.js, الأيقونات الأربعة PNG, .nojekyll

بعد النشر: افتح الرابط من كروم على الموبايل > "تثبيت التطبيق".
لو كان التطبيق متثبت قبل كده باسم أليف: امسحه وثبّته تاني عشان الاسم والأيقونة الجداد يظهروا.
مهم: اسمح بـ origin بتاع GitHub Pages (CORS) في webhooks الـ n8n التلاتة:
https://n8n.srv2239911.hstgr.cloud/webhook/aleef-scan
https://n8n.srv2239911.hstgr.cloud/webhook/Aleef
https://n8n.srv2239911.hstgr.cloud/webhook/6026444d-5f1e-4f56-8046-333c91c3e6bd  (استشاري السلوك)

== تشغيل حجز المواعيد (بوت، من غير حسابات) ==
الصفحة: "حجز مواعيد" في القايمة فوق (#/booking). الزائر بيكلم البوت ويديله اسمه ورقمه واليوم والساعة، ويضغط "تأكيد الحجز".

1) Supabase: افتح SQL Editor وشغل schema.sql كله (مرة واحدة). الحجوزات بتتخزن في جدول bookings
   وتشوفها من Table Editor. محدش من الزوار يقدر يقرا الأسماء أو الأرقام.
2) Google Sheets: اعمل Sheet جديدة، سمّي التاب Sheet1 (أو غيّر الاسم في النودات)، وحط في الصف الأول العناوين دي بالظبط (A:H):
   created | name | phone | pet | service | day | date | time
   وخد الـ ID من الرابط (الجزء اللي بين /d/ و /edit).
3) n8n:
   - اقفل (Deactivate) الـ workflow القديم اللي مساره petcare-book.
   - Import from file: n8n-booking-workflow.json
   - في نود "Append to Sheet": اختار حساب Google Sheets (Credential) وحط الـ ID مكان PASTE_GOOGLE_SHEET_ID_HERE.
   - تأكد إن نود Gemini عليه الـ Credential بتاعك.
   - Publish/Activate. العنوان ثابت: .../webhook/petcare-book
4) ارفع الملفات على GitHub Pages (index.html, extra.js, config.js, sw.js, schema.sql مش لازم). امسح clinic.html و chat.js من الـ repo.

- الإلغاء: العميل بيقول للبوت إنه عايز يلغي ويدّيله رقمه وميعاد الحجز، والحجز بيتمسح من Supabase ومن الشيت. لازم تشغل دالة cancel_booking (آخر schema.sql) وتختار حساب Google Sheets والـ ID في نودات Lookup Sheet و Delete Row كمان.

ملاحظات:
- مفيش لوحة للعيادة: العيادة بتتابع الحجوزات من Google Sheets أو من جدول bookings في Supabase.
- لو الحجز اتسجل في Supabase وفشل الـ Sheets، الحجز يفضل محفوظ في Supabase.
- الحد الأقصى 3 حجوزات قادمة للرقم الواحد. الميعاد مينفعش يتحجز مرتين (محمي في قاعدة البيانات).
