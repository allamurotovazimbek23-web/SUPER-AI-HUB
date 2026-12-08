# SUPER-AI HUB

Bitta ilovada OpenAI, Claude, Gemini, OpenRouter, Groq va boshqa SI modellar.
Vercel Serverless + Supabase + Tailwind/Vanilla JS.

## O'rnatish
1. Supabase loyihasi oching, SQL Editor ga supabase.sql ni to'liq joylab RUN bosing (qayta ishga tushirish ham xavfsiz).
2. Vercel, New Project, shu GitHub repozitoriyni import qiling.
3. Environment Variables (Vercel, Settings, Environment Variables):
   - SUPABASE_URL
   - SUPABASE_SERVICE_KEY (service_role kaliti, maxfiy!)
   - SUPABASE_ANON_KEY (ixtiyoriy, kirish uchun)
   - ADMIN_SECRET (admin panelga kirish uchun maxfiy so'z)
   - ADMIN_EMAIL (admin hisobi emaili)
4. Deploy. Admin email bilan ro'yxatdan o'ting, Admin tabida API kalitlarni kiriting.

## Muhim
- Profil va 50 kredit auth.users ga yangi foydalanuvchi qo'shilganda avtomatik yaratiladi.
- API kaliti kiritilmagan bo'lsa ilova demo rejimda ishlaydi va kredit yechilmaydi.
- Admin (ADMIN_EMAIL) uchun barcha vazifalar bepul.

## Narxlar
Suhbat/lichka/post 2, reja 8, kitob/mustaqil ish 10. Slayd: 8 tagacha bepul, undan keyin 8 kredit va har ortiqcha slayd 2 kredit. Qoida: api/_lib.js.
