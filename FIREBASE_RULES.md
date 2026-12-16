# إعداد Firebase لتطبيق واتساب الذهبي (index.html)

التطبيق بيستخدم مشروع Firebase `rji3-7b3ec`، وبيحوّل رقم الهاتف لإيميل داخلي `رقم@goks.app` مع كلمة السر (لأن SMS محتاج خطة مدفوعة).

1. **Authentication ← Sign-in method**: فعّل **Email/Password**.
2. **Realtime Database ← Create database** (لو لسه معملتهاش) ← **Rules**، الصق ده واعمل Publish:

```json
{
  "rules": {
    "users": {
      ".read": "auth != null",
      "$uid": { ".write": "auth != null && auth.uid === $uid" }
    },
    "phones": {
      ".read": "auth != null",
      "$digits": { ".write": "auth != null && !data.exists() && newData.val() === auth.uid" }
    },
    "userChats": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        "$key": { ".write": "auth != null && (auth.uid === $uid || $key.contains(auth.uid))" }
      }
    },
    "messages": {
      "$key": {
        ".read": "auth != null && $key.contains(auth.uid)",
        ".write": "auth != null && $key.contains(auth.uid)",
        "$mid": {
          ".validate": "newData.hasChild('from') && (data.exists() ? newData.child('from').val() === data.child('from').val() : newData.child('from').val() === auth.uid)"
        }
      }
    },
    "statuses": {
      "$uid": {
        ".read": "auth != null",
        ".write": "auth != null && auth.uid === $uid"
      }
    },
    "channels": {
      ".read": "auth != null",
      "$cid": {
        ".write": "auth != null && ((!data.exists() && newData.child('owner').val() === auth.uid) || (data.exists() && data.child('owner').val() === auth.uid))"
      }
    },
    "channelPosts": {
      "$cid": {
        ".read": "auth != null",
        ".write": "auth != null && root.child('channels').child($cid).child('owner').val() === auth.uid"
      }
    },
    "channelFollowers": {
      "$cid": {
        ".read": "auth != null",
        "$uid": { ".write": "auth != null && auth.uid === $uid" }
      }
    },
    "userChannels": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid"
      }
    },
    "userStickers": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid"
      }
    },
    "aiChat": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid"
      }
    },
    "saved": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid"
      }
    }
  }
}
```

## Goks AI
ضيف في Vercel (مشروع goks ← Settings ← Environment Variables) متغير `GEMINI_API_KEY` بمفتاح مجاني من aistudio.google.com ثم Redeploy. من غيره الـ AI بيرد برسالة إنه مش متفعل.

## ملاحظات
- الرسائل والصور والملصقات والحالات (نص/صورة/فيديو) والقنوات بتتخزن في Firebase.
- فيديو الحالة بيترفع على Cloudinary (حد 60MB).
- الحالات والمسجلين مقروءين لأي مستخدم مسجل (التطبيق بيعرض بس جهات الاتصال).
