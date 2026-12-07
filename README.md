# Javshani

ჯავშნის პლატფორმის ფრონტენდი (Vite + React 19 + Tailwind v4). ერთი აპი ყველა ორგანიზაციისთვის:
სახელი, ჩართული მოდულები და ტერმინოლოგია (კლიენტი/პაციენტი, სპეციალისტი/ექიმი) ბექენდიდან მოდის (`/api/tenant`).

## ლოკალურად

```bash
npm install
VITE_TENANT=sense npm run dev   # http://localhost:5173, /api → localhost:5114
```

პროდაქშენში ორგანიზაცია ქვედომენიდან დგინდება: `sense.<domain>` → `sense`.

ბექენდი: `verve-reservation-system-api`. წარმოშობა: `tline-reservation` (Verve).

## Deploy

`vercel.json`-ში `/api` rewrite განზრახ ამოღებულია: ძველი ვერსია Verve-ის production API-ზე მიდიოდა.
ახალი API-ს გაშვების შემდეგ დაამატეთ `{ "source": "/api/(.*)", "destination": "https://<new-api-host>/api/$1" }`.
