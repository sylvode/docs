---
title: حماية الشبكة
---

# حماية الشبكة

---

## حظر الإعلانات والنطاقات الضارة {#adblock}

يتضمن SD محرك adblock مدمج يحظر الإعلانات والمتتبعات والنطاقات الضارة المعروفة على مستوى DNS عن طريق كتابة إدخالات في ملف hosts النظام (`/etc/hosts` على لينكس/macOS، `C:\Windows\System32\drivers\etc\hosts` على ويندوز). تُخزَّن قوائم التصفية محلياً تحت `~/.sd/adblock/` وتدعم كلاً من بنية Adblock Plus (ABP) وتنسيق hosts.

### كيف يعمل

عند تمكين adblock، يقوم SD بـ:

1. تنزيل قوائم التصفية المُهيَّأة (EasyList وabuse.ch URLhaus وغيرها)
2. تحليل قواعد ABP (`||domain.com^`) وإدخالات hosts (`0.0.0.0 domain.com`)
3. كتابة جميع النطاقات المحظورة في ملف hosts النظام، مُشيراً إليها بـ `0.0.0.0`
4. تسجيل كل بحث عن نطاق محظور في `~/.sd/adblock/blocked_log.jsonl`

::: tip
للتصفية الكاملة على مستوى DNS مع إعادة التوجيه إلى الخادم المنبع، ادمج adblock مع [وكيل DNS](#dns-proxy). يدمج الوكيل قواعد adblock وموجات نطاق IOC وقوائم الحظر المخصصة في محلل واحد.
:::

### الأوامر

#### تمكين الحماية

تنزيل قوائم التصفية وتثبيت حظر DNS عبر ملف hosts. يتطلب صلاحيات الجذر/المسؤول.

```bash
sudo sd adblock enable
```

المخرجات:

```
>>> Enabling adblock protection...
  Loaded 4 lists (128432 rules)
success: Adblock enabled: 95211 domains blocked via /etc/hosts
  Lists: ["easylist", "easyprivacy", "urlhaus-domains", "malware-domains"]
  Log: /home/user/.sd/adblock/blocked_log.jsonl
```

#### تعطيل الحماية

إزالة جميع إدخالات SD من ملف hosts. تُحفظ بيانات الاعتماد والقوائم المؤقتة.

```bash
sudo sd adblock disable
```

#### مزامنة قوائم التصفية

إجبار إعادة تنزيل جميع قوائم التصفية المُهيَّأة. إذا كان adblock مُمكَّناً حالياً، يُحدَّث ملف hosts تلقائياً بالقواعد الجديدة.

```bash
sudo sd adblock sync
```

#### عرض الإحصاءات

عرض الحالة الحالية وقوائم محملة وعدد القواعد وحجم سجل الحظر.

```bash
sd adblock stats
```

المخرجات:

```
Adblock Engine Statistics
  Status:        ENABLED
  Lists loaded:  4
  Total rules:   128432
  Cache dir:     /home/user/.sd/adblock
  Last sync:     2026-03-20T14:30:00Z
  Blocked log:   1842 entries

  - easylist
  - easyprivacy
  - urlhaus-domains
  - malware-domains
```

#### التحقق من URL أو نطاق

اختبار ما إذا كان URL أو نطاق محدد محظوراً بقوائم التصفية الحالية.

```bash
sd adblock check ads.example.com
sd adblock check https://tracker.analytics.io/pixel.js
```

إذا لم يكن النطاق مؤهلاً بالكامل مع مخطط، يُضيف SD تلقائياً `https://`.

المخرجات:

```
BLOCKED ads.example.com -> Ads
```

أو:

```
ALLOWED docs.example.com
```

#### عرض سجل الحظر

عرض إدخالات الحظر الأخيرة من سجل JSONL المستمر. يتحكم العلم `--count` في عدد الإدخالات المُعروضة (الافتراضي: 50).

```bash
sd adblock log
sd adblock log --count 100
```

كل إدخال سجل يحتوي على طابع زمني ونطاق وURL وفئة ومصدر.

#### إضافة قائمة تصفية مخصصة

إضافة قائمة تصفية خارجية أو مخصصة بالاسم والـ URL. يُصنِّف العلم `--category` القائمة (الافتراضي: `unknown`).

الفئات المتاحة: `ads`, `tracking`, `malware`, `social`.

```bash
sd adblock add my-blocklist https://example.com/blocklist.txt --category malware
```

#### إزالة قائمة تصفية

إزالة قائمة تصفية مُضافة مسبقاً بالاسم.

```bash
sd adblock remove my-blocklist
```

### قوائم التصفية الافتراضية

يُشحن SD مع مصادر التصفية المدمجة التالية:

| القائمة | الفئة | الوصف |
|------|----------|-------------|
| EasyList | الإعلانات | قائمة تصفية إعلانات يُصانها المجتمع |
| EasyPrivacy | التتبع | حماية المتتبعات وبصمة الأصابع |
| URLhaus Domains | البرامج الضارة | نطاقات URLhaus الضارة من abuse.ch |
| Malware Domains | البرامج الضارة | نطاقات توزيع برامج ضارة معروفة |

### تنسيق قائمة التصفية

القوائم المخصصة يمكنها استخدام بنية Adblock Plus (ABP) أو تنسيق hosts:

**تنسيق ABP:**

```
||ads.example.com^
||tracker.analytics.io^
```

**تنسيق Hosts:**

```
0.0.0.0 ads.example.com
127.0.0.1 tracker.analytics.io
```

الأسطر التي تبدأ بـ `!` أو `#` أو `[` تُعامَل كتعليقات وتُتجاهَل.

### هيكل دليل البيانات

```
~/.sd/adblock/
  enabled           # Flag file (present when adblock is active)
  config.json       # Source list configuration
  blocked_log.jsonl # Persistent block log
  lists/            # Cached filter list files
```

::: warning
تمكين وتعطيل adblock يُعدِّل ملف hosts النظام. استخدم دائماً `sd adblock disable` لإزالة الإدخالات بنظافة بدلاً من تحرير ملف hosts يدوياً. يتطلب الأمر صلاحيات الجذر/المسؤول.
:::

### أمثلة

**سير عمل الإعداد الكامل:**

```bash
# تمكين بالقوائم الافتراضية
sudo sd adblock enable

# إضافة قائمة حظر برامج ضارة مخصصة
sd adblock add threatfox-domains https://threatfox.abuse.ch/export/hostfile/ --category malware

# إعادة المزامنة لتنزيل القائمة الجديدة
sudo sd adblock sync

# التحقق من حظر نطاق ضار معروف
sd adblock check malware-c2.example.com

# فحص الإحصاءات
sd adblock stats

# عرض الحظوريات الأخيرة
sd adblock log --count 20
```

**التعطيل والتنظيف:**

```bash
sudo sd adblock disable
```

### الخطوات التالية

- إعداد [وكيل DNS](#dns-proxy) للتصفية الكاملة على مستوى DNS مع إعادة التوجيه إلى الخادم المنبع
- تهيئة [تنبيهات Webhook](../alerts/) للحصول على إشعارات عند حظر النطاقات
- استكشاف [مرجع CLI](/ar/sd/cli/) للحصول على قائمة الأوامر الكاملة

---

## وكيل DNS {#dns-proxy}

يبدأ الأمر `sd dns-proxy` خادم وكيل DNS محلي يعترض استعلامات DNS ويُصفِّيها عبر ثلاثة محركات قبل إعادة التوجيه إلى محلل المنبع:

1. **محرك Adblock** -- يحظر الإعلانات والمتتبعات والنطاقات الضارة من قوائم التصفية
2. **موجة نطاق IOC** -- يحظر النطاقات من مؤشرات اختراق استخبارات التهديدات
3. **قائمة حظر DNS المخصصة** -- يحظر النطاقات من القوائم المعرَّفة من قِبل المستخدم

الاستعلامات التي تطابق أي مرشح تُجاب بـ `0.0.0.0` (NXDOMAIN). جميع الاستعلامات الأخرى تُعاد إلى خادم DNS المنبع المُهيَّأ. كل استعلام وحالة تحليله مُسجَّلان في ملف JSONL.

### بدء سريع

```bash
# بدء وكيل DNS بالإعدادات الافتراضية (استماع 127.0.0.1:53، منبع 8.8.8.8:53)
sudo sd dns-proxy
```

::: tip
يستمع الوكيل على المنفذ 53 افتراضياً، الذي يتطلب صلاحيات الجذر. للاختبار غير المتميز، استخدم منفذاً عالياً مثل `--listen 127.0.0.1:5353`.
:::

### خيارات الأمر

```bash
sd dns-proxy [OPTIONS]
```

| الخيار | الافتراضي | الوصف |
|--------|---------|-------------|
| `--listen` | `127.0.0.1:53` | العنوان والمنفذ للاستماع عليهما |
| `--upstream` | `8.8.8.8:53` | خادم DNS المنبع لإعادة توجيه الاستعلامات غير المحظورة إليه |
| `--log-path` | `/tmp/sd-dns.log` | مسار ملف سجل استعلام JSONL |

### أمثلة الاستخدام

#### الاستخدام الأساسي

بدء الوكيل على العنوان الافتراضي مع Google DNS كمنبع:

```bash
sudo sd dns-proxy
```

المخرجات:

```
>>> Starting DNS proxy (listen=127.0.0.1:53, upstream=8.8.8.8:53, log=/tmp/sd-dns.log)
>>> Filter engines: adblock + dns_blocklist + ioc_domains
>>> Press Ctrl+C to stop.
```

#### عنوان استماع ومنبع مخصصان

استخدام Cloudflare DNS كمنبع والاستماع على منفذ مخصص:

```bash
sudo sd dns-proxy --listen 127.0.0.1:5353 --upstream 1.1.1.1:53
```

#### مسار سجل مخصص

كتابة سجلات الاستعلام إلى موقع محدد:

```bash
sudo sd dns-proxy --log-path /var/log/sd/dns-queries.jsonl
```

#### الدمج مع Adblock

يُحمِّل وكيل DNS تلقائياً قوائم تصفية adblock من `~/.sd/adblock/`. للحصول على أفضل تغطية:

```bash
# الخطوة 1: تمكين ومزامنة قوائم adblock
sudo sd adblock enable
sd adblock sync

# الخطوة 2: بدء وكيل DNS (يلتقط قواعد adblock تلقائياً)
sudo sd dns-proxy
```

يقرأ الوكيل نفس قوائم التصفية المؤقتة المستخدمة من قِبل `sd adblock`. أي قوائم مُضافة عبر `sd adblock add` تُتاح تلقائياً للوكيل بعد إعادة تشغيله.

### تهيئة نظامك لاستخدام الوكيل

#### لينكس (systemd-resolved)

تحرير `/etc/systemd/resolved.conf`:

```ini
[Resolve]
DNS=127.0.0.1
```

ثم إعادة التشغيل:

```bash
sudo systemctl restart systemd-resolved
```

#### لينكس (resolv.conf)

```bash
echo "nameserver 127.0.0.1" | sudo tee /etc/resolv.conf
```

#### macOS

```bash
sudo networksetup -setdnsservers Wi-Fi 127.0.0.1
```

للعودة إلى الإعدادات الافتراضية:

```bash
sudo networksetup -setdnsservers Wi-Fi empty
```

::: warning
إعادة توجيه جميع حركة مرور DNS إلى الوكيل المحلي تعني أنه إذا توقف الوكيل، سيفشل تحليل DNS حتى تُعيد الإعدادات الأصلية أو تُعيد تشغيل الوكيل.
:::

### تنسيق السجل

يكتب وكيل DNS تنسيق JSONL (كائن JSON واحد لكل سطر) إلى مسار السجل المُهيَّأ. كل إدخال يحتوي على:

```json
{
  "timestamp": "2026-03-20T14:30:00.123Z",
  "query": "ads.example.com",
  "type": "A",
  "action": "blocked",
  "filter": "adblock",
  "upstream_ms": null
}
```

```json
{
  "timestamp": "2026-03-20T14:30:00.456Z",
  "query": "docs.example.com",
  "type": "A",
  "action": "forwarded",
  "filter": null,
  "upstream_ms": 12
}
```

| الحقل | الوصف |
|-------|-------------|
| `timestamp` | الطابع الزمني ISO 8601 للاستعلام |
| `query` | اسم النطاق المُستعلَم عنه |
| `type` | نوع سجل DNS (A، AAAA، CNAME، إلخ) |
| `action` | `blocked` أو `forwarded` |
| `filter` | المرشح الذي تطابق: `adblock`، `ioc`، `blocklist`، أو `null` |
| `upstream_ms` | وقت الذهاب والعودة إلى DNS المنبع (null إذا كان محظوراً) |

### البنية المعمارية

```
Client DNS Query (port 53)
        |
        v
  +------------------+
  |  sd dns-proxy     |
  |                  |
  |  1. Adblock      |---> blocked? --> respond 0.0.0.0
  |  2. IOC domains  |---> blocked? --> respond 0.0.0.0
  |  3. DNS blocklist |---> blocked? --> respond 0.0.0.0
  |                  |
  |  Not blocked:    |
  |  Forward to      |---> upstream DNS (e.g. 8.8.8.8)
  |  upstream         |<--- response
  |                  |
  |  Log to JSONL    |
  +------------------+
        |
        v
  Client receives response
```

### التشغيل كخدمة

لتشغيل وكيل DNS كخدمة systemd مستمرة:

```bash
# إنشاء ملف وحدة systemd
sudo tee /etc/systemd/system/sd-dns.service << 'EOF'
[Unit]
Description=SD DNS Proxy
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sd dns-proxy --listen 127.0.0.1:53 --upstream 8.8.8.8:53 --log-path /var/log/sd/dns-queries.jsonl
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

# تمكين والبدء
sudo systemctl daemon-reload
sudo systemctl enable --now sd-dns
```

::: tip
لتجربة خلفية مُدارة بالكامل، فكِّر في استخدام `sd daemon` بدلاً من ذلك، الذي يجمع بين مراقبة الملفات في الوقت الفعلي وتحديثات التوقيعات التلقائية ويمكن توسيعه ليشمل وظيفة وكيل DNS.
:::

### الخطوات التالية

- تهيئة [قوائم تصفية Adblock](#adblock) للحظر الشامل للنطاقات
- إعداد [المراقبة في الوقت الفعلي](../realtime/) لحماية نظام الملفات جنباً إلى جنب مع تصفية DNS
- مراجعة [مرجع الإعدادات](/ar/sd/configuration/#reference) لإعدادات الوكيل ذات الصلة
