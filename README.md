# Kuswāt ওয়েবসাইট — সেটআপ গাইড

এই ফোল্ডারে আপনার পুরো ওয়েবসাইট আছে — হোমপেজ, শপ পেজ, আর একটা অ্যাডমিন প্যানেল যেখান থেকে আপনি লগইন করে প্রোডাক্ট, ক্যাটাগরি, লোগো, WhatsApp/bKash/Nagad নাম্বার এডিট করতে পারবেন।

নিচের ধাপগুলো একবার করলেই সাইট পুরোপুরি লাইভ ও এডিটেবল হয়ে যাবে। সব ধাপ ফ্রি।

---

## ধাপ ১ — GitHub-এ কোড আপলোড করুন

1. [github.com](https://github.com)-এ গিয়ে একটা ফ্রি অ্যাকাউন্ট খুলুন (না থাকলে)।
2. **New repository** এ ক্লিক করুন। নাম দিন `kuswat-website`, **Public** সিলেক্ট করে **Create repository** চাপুন।
3. পরের পেজে **"uploading an existing file"** লিংকে ক্লিক করুন।
4. এই ফোল্ডারের **সব ফাইল ও সাবফোল্ডার** (css, js, content, admin, images, index.html, shop.html — সব) টেনে এনে ছেড়ে দিন (drag & drop)।
5. নিচে **Commit changes** চাপুন।

---

## ধাপ ২ — Netlify-তে ডিপ্লয় করুন

1. [netlify.com](https://netlify.com)-এ গিয়ে **Sign up** করুন — "Sign up with GitHub" সিলেক্ট করলে সহজ হবে।
2. **Add new site → Import an existing project** চাপুন।
3. **GitHub** সিলেক্ট করুন, `kuswat-website` রিপোজিটরি বেছে নিন।
4. Build settings একদম খালি রাখুন (Build command ও Publish directory ফাঁকা/ডিফল্ট রাখুন — কারণ এটা একটা সাধারণ static সাইট, কোনো বিল্ড লাগবে না)।
5. **Deploy site** চাপুন। ১-২ মিনিটে একটা লিংক পাবেন (যেমন `random-name-123.netlify.app`) — এটাই আপনার লাইভ সাইট।

👉 চাইলে পরে **Site settings → Change site name** থেকে নাম বদলে আরো সুন্দর লিংক করতে পারবেন (যেমন `kuswat.netlify.app`, যদি খালি থাকে)।

---

## ধাপ ৩ — Admin Login চালু করুন (Identity + Git Gateway)

1. আপনার Netlify সাইটের Dashboard-এ যান → **Identity** ট্যাবে ক্লিক করুন → **Enable Identity** চাপুন।
2. **Identity → Settings and usage → Registration preferences** এ গিয়ে **Invite only** সিলেক্ট করুন (যাতে আর কেউ নিজে নিজে সাইন আপ করতে না পারে)।
3. একটু নিচে **Services → Git Gateway** এ গিয়ে **Enable Git Gateway** চাপুন।
4. **Identity ট্যাবে** ফিরে গিয়ে **Invite users** চাপুন, নিজের ইমেইল দিন, **Send** করুন।
5. আপনার ইমেইলে একটা ইনভাইট লিংক আসবে — সেটায় ক্লিক করে একটা পাসওয়ার্ড সেট করুন। এতে আপনি অ্যাডমিন হিসেবে লগইন হয়ে যাবেন।

---

## ধাপ ৪ — Admin Panel ব্যবহার করুন

এখন থেকে আপনার সাইট লিংকের পরে `/admin/` যোগ করলেই এডিট প্যানেল খুলবে:

```
https://আপনার-সাইট-নাম.netlify.app/admin/
```

লগইন করার পর তিনটা সেকশন দেখবেন:
- **Shop Settings** — ব্যবসার নাম, লোগো, WhatsApp/bKash/Nagad নাম্বার, Facebook/Messenger/Instagram লিংক, ইমেইল
- **Categories** — মেনুতে যে ক্যাটাগরি দেখাবে (এখন আছে: Necklace, Hair Clip, Earrings)
- **Products** — সব প্রোডাক্ট, দাম, ছবি, বিবরণ

যেকোনো কিছু এডিট করে **Publish** চাপলেই ১-২ মিনিটে আপনার সাইটে সবার জন্য পরিবর্তনটা দেখা যাবে।

> এখন সাইটে যে নাম্বার ও প্রোডাক্টগুলো আছে সব placeholder/নমুনা — Shop Settings-এ গিয়ে প্রথমেই আসল WhatsApp/bKash/Nagad নাম্বার বসিয়ে নিন।

---

## ধাপ ৫ (ঐচ্ছিক) — `admin/config.yml`-এ সাইটের লিংক বসান

GitHub-এ গিয়ে `admin/config.yml` ফাইলটা খুলে (পেন্সিল আইকনে ক্লিক করে এডিট করুন), উপরের দিকে এই দুই লাইন খুঁজে বের করুন:

```
site_url: https://YOUR-SITE-NAME.netlify.app
display_url: https://YOUR-SITE-NAME.netlify.app
```

`YOUR-SITE-NAME` এর জায়গায় আপনার আসল Netlify সাইটের নাম বসিয়ে **Commit changes** করুন।

---

## কীভাবে কাজ করবে অর্ডার সিস্টেম

কাস্টমার প্রোডাক্ট পছন্দ করে কার্টে যোগ করবে, তারপর Checkout-এ নাম/ফোন/ঠিকানা দিয়ে পেমেন্ট মেথড (COD/bKash/Nagad) বেছে **"Confirm via WhatsApp"** চাপলে — অর্ডারের পুরো বিবরণসহ একটা WhatsApp মেসেজ তৈরি হয়ে আপনার নাম্বারে যাবে। কোনো পেমেন্ট গেটওয়ে নেই, তাই কোনো ফি কাটা যাবে না।

---

## সমস্যা হলে

- সাইট লাইভ হওয়ার পরও যদি প্রোডাক্ট/দাম দেখা না যায়, ১-২ মিনিট অপেক্ষা করুন (Netlify পরিবর্তন আপলোড করতে একটু সময় নেয়)।
- `/admin/` পেজ লগইন না করলে কিছু এডিট করা যাবে না — ধাপ ৩ আবার চেক করুন।
