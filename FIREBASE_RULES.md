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
    }
  }
}
```

## ملاحظات
- الرسائل النصية والصور وجهات الاتصال والمواقع بتوصل لحظيًا، مع علامات ✓ ✓✓ والأزرق عند القراءة.
- التسجيلات الصوتية والاستطلاعات والمجموعات والمكالمات والحالات لسه تجريبية محلية.
- بدء محادثة جديدة: زر 💬 ثم رقم مسجل في التطبيق.
