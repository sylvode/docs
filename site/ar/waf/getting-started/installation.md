---
title: التثبيت
description: "تثبيت WAF باستخدام Docker Compose أو Cargo أو البناء من المصدر. يتضمن المتطلبات الأولية وملاحظات المنصة والتحقق بعد التثبيت."
---
# التثبيت

يدعم WAF ثلاث طرق للتثبيت. اختر الطريقة الأنسب لسير عملك.

::: tip موصى به
**Docker Compose** هو أسرع طريقة للبدء. يُشغِّل WAF وPostgreSQL وواجهة المستخدم الإدارية بأمر واحد.
:::

## المتطلبات الأولية

| المتطلب | الحد الأدنى | ملاحظات |
|-------------|---------|-------|
| نظام التشغيل | Linux (x86_64, aarch64)، macOS (12+) | Windows عبر WSL2 |
| PostgreSQL | 16+ | مضمَّن في Docker Compose |
| Rust (البناء من المصدر فقط) | 1.95 | غير مطلوب لتثبيت Docker |
| Node.js (بناء واجهة المستخدم الإدارية فقط) | 18+ | غير مطلوب لتثبيت Docker |
| Docker | 20.10+ | أو Podman 3.0+ |
| مساحة القرص | 500 ميغابايت | ~100 ميغابايت ثنائي + ~400 ميغابايت بيانات PostgreSQL |
| الذاكرة العشوائية | 512 ميغابايت | يُنصح بـ 2 غيغابايت+ للإنتاج |

## الطريقة 1: Docker Compose (موصى به)

استنسخ المستودع وابدأ جميع الخدمات بـ Docker Compose:

```bash
git clone https://github.com/sylvode/waf
cd waf

# راجع وعدِّل متغيرات البيئة في docker-compose.yml
# (كلمة مرور قاعدة البيانات وبيانات اعتماد المسؤول ومنافذ الاستماع)
docker compose up -d
```

يُشغِّل هذا ثلاثة حاويات:

| الحاوية | المنفذ | الوصف |
|-----------|------|-------------|
| `waf` | `80`، `443` | الوكيل العكسي (HTTP + HTTPS) |
| `waf` | `9527` | واجهة برمجة الإدارة + واجهة Vue 3 |
| `postgres` | `5432` | قاعدة بيانات PostgreSQL 16 |

تحقق من النشر:

```bash
# تحقق من حالة الحاوية
docker compose ps

# تحقق من نقطة نهاية الصحة
curl http://localhost:9527/health
```

افتح واجهة المستخدم الإدارية على `http://localhost:9527` وسجِّل الدخول ببيانات الاعتماد الافتراضية: `admin` / `admin`.

::: warning تغيير كلمة المرور الافتراضية
غيِّر كلمة مرور المسؤول الافتراضية فور تسجيل الدخول الأول. انتقل إلى **الإعدادات > الحساب** في واجهة المستخدم الإدارية أو استخدم API.
:::

### Docker Compose مع Podman

إذا كنت تستخدم Podman بدلاً من Docker:

```bash
podman-compose up -d --build
```

::: info DNS في Podman
عند استخدام Podman، عنوان محلل DNS للاتصال بين الحاويات هو `10.89.0.1` بدلاً من `127.0.0.11` الخاص بـ Docker. يتعامل ملف `docker-compose.yml` المرفق مع هذا تلقائياً.
:::

## الطريقة 2: تثبيت Cargo

إذا كان لديك Rust مثبت، يمكنك تثبيت WAF من المستودع:

```bash
git clone https://github.com/sylvode/waf
cd waf
cargo build --release
```

الملف الثنائي موجود في `target/release/prx-waf`. انسخه إلى PATH:

```bash
sudo cp target/release/prx-waf /usr/local/bin/prx-waf
```

::: warning تبعيات البناء
يُجمِّع بناء Cargo التبعيات الأصلية. على Debian/Ubuntu قد تحتاج:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
على macOS، يلزم توافر Xcode Command Line Tools:
```bash
xcode-select --install
```
:::

### إعداد قاعدة البيانات

يتطلب WAF قاعدة بيانات PostgreSQL 16+:

```bash
# إنشاء قاعدة البيانات والمستخدم
createdb prx_waf
createuser prx_waf

# تشغيل الترحيلات
./target/release/prx-waf -c configs/default.toml migrate

# إنشاء مستخدم المسؤول الافتراضي (admin/admin)
./target/release/prx-waf -c configs/default.toml seed-admin
```

### بدء تشغيل الخادم

```bash
./target/release/prx-waf -c configs/default.toml run
```

يُشغِّل هذا الوكيل العكسي على المنفذين 80/443 وواجهة برمجة الإدارة على المنفذ 9527.

## الطريقة 3: البناء من المصدر (للتطوير)

للتطوير مع إعادة التحميل المباشر لواجهة المستخدم الإدارية:

```bash
git clone https://github.com/sylvode/waf
cd waf

# بناء الواجهة الخلفية بـ Rust
cargo build

# بناء واجهة المستخدم الإدارية
cd web/admin-ui
npm install
npm run build
cd ../..

# بدء تشغيل خادم التطوير
cargo run -- -c configs/default.toml run
```

### بناء واجهة المستخدم الإدارية للإنتاج

```bash
cd web/admin-ui
npm install
npm run build
```

تُضمَّن الملفات المبنية في الملف الثنائي بـ Rust في وقت التجميع وتُخدَّم بواسطة خادم API.

## خدمة systemd

للنشرات الإنتاجية على المعدن المجرد، أنشئ خدمة systemd:

```ini
# /etc/systemd/system/prx-waf.service
[Unit]
Description=WAF Web Application Firewall
After=network.target postgresql.service

[Service]
Type=simple
User=waf
ExecStart=/usr/local/bin/prx-waf -c /etc/waf/config.toml run
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now prx-waf
sudo systemctl status prx-waf
```

## التحقق من التثبيت

بعد التثبيت، تحقق من تشغيل WAF:

```bash
# تحقق من نقطة نهاية الصحة
curl http://localhost:9527/health

# تحقق من واجهة المستخدم الإدارية
curl -s http://localhost:9527 | head -5
```

سجِّل الدخول إلى واجهة المستخدم الإدارية على `http://localhost:9527` للتحقق من تحميل لوحة التحكم بشكل صحيح.

## الخطوات التالية

- [البدء السريع](#quickstart) -- حماية تطبيقك الأول في 5 دقائق
- [الإعداد](/ar/waf/configuration/) -- تخصيص إعدادات WAF
- [محرك القواعد](/ar/waf/rules/) -- فهم خط أنابيب الكشف

---

## البدء السريع {#quickstart}

يأخذك هذا الدليل من الصفر إلى تطبيق ويب محمي بالكامل في أقل من 5 دقائق. بنهاية الدليل، سيوجه WAF الحركة إلى خادمك الخلفي ويحجب الهجمات الشائعة ويسجل أحداث الأمن.

::: tip المتطلبات الأولية
تحتاج إلى Docker وDocker Compose مثبتَيْن. راجع [دليل التثبيت](/ar/waf/getting-started/installation) للطرق الأخرى.
:::

### الخطوة 1: بدء تشغيل WAF

استنسخ المستودع وابدأ جميع الخدمات:

```bash
git clone https://github.com/sylvode/waf
cd waf
docker compose up -d
```

تحقق من تشغيل جميع الحاويات:

```bash
docker compose ps
```

المخرجات المتوقعة:

```
NAME         SERVICE     STATUS
waf      waf     running
postgres     postgres    running
```

### الخطوة 2: تسجيل الدخول إلى واجهة المستخدم الإدارية

افتح متصفحك وانتقل إلى `http://localhost:9527`. سجِّل الدخول ببيانات الاعتماد الافتراضية:

- **اسم المستخدم:** `admin`
- **كلمة المرور:** `admin`

::: warning
غيِّر كلمة المرور الافتراضية فور تسجيل دخولك الأول.
:::

### الخطوة 3: إضافة مضيف خلفي

أضف أول مضيف محمي عبر واجهة المستخدم الإدارية أو عبر API:

**عبر واجهة المستخدم الإدارية:**
1. انتقل إلى **Hosts** في الشريط الجانبي
2. انقر **Add Host**
3. أدخِل:
   - **Host:** `example.com` (النطاق الذي تريد حمايته)
   - **Remote Host:** `192.168.1.100` (عنوان IP الخادم الخلفي)
   - **Remote Port:** `8080` (منفذ الخادم الخلفي)
   - **Guard Status:** مُفعَّل
4. انقر **Save**

**عبر API:**

```bash
# الحصول على رمز JWT
TOKEN=$(curl -s -X POST http://localhost:9527/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}' | jq -r '.token')

# إضافة مضيف
curl -X POST http://localhost:9527/api/hosts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "example.com",
    "port": 80,
    "remote_host": "192.168.1.100",
    "remote_port": 8080,
    "guard_status": true
  }'
```

### الخطوة 4: اختبار الحماية

أرسل طلباً شرعياً عبر الوكيل:

```bash
curl -H "Host: example.com" http://localhost/
```

يجب أن تتلقى الاستجابة الطبيعية لخادمك الخلفي. الآن اختبر حجب WAF لمحاولة حقن SQL:

```bash
curl -H "Host: example.com" "http://localhost/?id=1%20OR%201=1--"
```

الاستجابة المتوقعة: **403 Forbidden**

اختبر محاولة XSS:

```bash
curl -H "Host: example.com" "http://localhost/?q=<script>alert(1)</script>"
```

الاستجابة المتوقعة: **403 Forbidden**

اختبر محاولة تجاوز المسار:

```bash
curl -H "Host: example.com" "http://localhost/../../etc/passwd"
```

الاستجابة المتوقعة: **403 Forbidden**

### الخطوة 5: مراقبة أحداث الأمن

اعرض الهجمات المحجوبة في واجهة المستخدم الإدارية:

1. انتقل إلى **Security Events** في الشريط الجانبي
2. يجب أن ترى الطلبات المحجوبة من الخطوة 4
3. كل حدث يُظهر نوع الهجوم وعنوان IP المصدر والقاعدة المُطابقة والطابع الزمني

أو استعلم عن الأحداث عبر API:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:9527/api/security-events
```

```json
{
  "events": [
    {
      "id": 1,
      "host": "example.com",
      "source_ip": "172.18.0.1",
      "attack_type": "sqli",
      "rule_id": "CRS-942100",
      "action": "block",
      "timestamp": "2026-03-21T10:05:32Z"
    }
  ]
}
```

### الخطوة 6: تفعيل المراقبة في الوقت الفعلي (اختياري)

اتصل بنقطة نهاية WebSocket لأحداث الأمن الحية:

```bash
# باستخدام websocat أو عميل WebSocket مشابه
websocat ws://localhost:9527/ws/events
```

تتدفق الأحداث في الوقت الفعلي عند كشف الهجمات وحجبها.

### ما حققته الآن

بعد إكمال هذه الخطوات، يشمل إعدادك:

| المكوِّن | الحالة |
|-----------|--------|
| الوكيل العكسي | يستمع على المنفذ 80/443 |
| محرك WAF | خط أنابيب كشف من 16 مرحلة نشط |
| القواعد المدمجة | OWASP CRS (أكثر من 310 قاعدة) مُفعَّلة |
| واجهة المستخدم الإدارية | تعمل على المنفذ 9527 |
| PostgreSQL | يخزِّن الإعدادات والقواعد والأحداث |
| المراقبة في الوقت الفعلي | تدفق أحداث WebSocket متاح |

### الخطوات التالية

- [محرك القواعد](/ar/waf/rules/) -- فهم كيفية عمل محرك قواعد YAML
- [بنية YAML](/ar/waf/rules/#yaml-syntax) -- تعلم مخطط القاعدة للقواعد المخصصة
- [الوكيل العكسي](/ar/waf/gateway/#reverse-proxy) -- تكوين موازنة الحمل وتوجيه الخادم الخلفي
- [SSL/TLS](/ar/waf/gateway/#ssl-tls) -- تفعيل HTTPS مع شهادات Let's Encrypt التلقائية
- [مرجع الإعداد](/ar/waf/configuration/#reference) -- ضبط كل جانب من جوانب WAF
