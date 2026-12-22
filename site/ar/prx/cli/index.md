---
title: مرجع سطر الأوامر
description: مرجع كامل لواجهة سطر أوامر prx.
---
# مرجع سطر الأوامر

ملف `prx` التنفيذي هو نقطة الدخول الوحيدة لجميع عمليات PRX -- المحادثة التفاعلية، إدارة الخادم، إدارة القنوات، وتشخيصات النظام.

## الرايات العامة

تُقبل هذه الرايات من جميع الأوامر الفرعية.

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--config` | `-c` | `~/.config/prx/config.toml` | مسار ملف الإعدادات |
| `--log-level` | `-l` | `info` | مستوى تفصيل السجل: `trace`، `debug`، `info`، `warn`، `error` |
| `--no-color` | | `false` | تعطيل المخرجات الملونة |
| `--quiet` | `-q` | `false` | إخفاء المخرجات غير الأساسية |
| `--help` | `-h` | | طباعة معلومات المساعدة |
| `--version` | `-V` | | طباعة الإصدار |

## الأوامر

| الأمر | الوصف |
|-------|-------|
| [`prx agent`](#agent) | تفاعل مع النموذج اللغوي لدورة واحدة (متوافق مع الأنابيب) |
| [`prx chat`](#chat) | محادثة طرفية غنية مع بث الاستجابات والسجل |
| [`prx daemon`](#daemon) | تشغيل بيئة PRX الكاملة (بوابة + قنوات + مهام دورية + تطور) |
| [`prx gateway`](#gateway) | خادم بوابة HTTP/WebSocket مستقل |
| [`prx onboard`](#onboard) | معالج الإعداد التفاعلي |
| [`prx channel`](#channel) | إدارة القنوات (عرض، إضافة، إزالة، تشغيل، فحص) |
| [`prx cron`](#cron) | إدارة المهام الدورية (عرض، إضافة، إزالة، إيقاف، استئناف) |
| [`prx evolution`](#evolution) | عمليات التطور الذاتي (الحالة، السجل، الإعدادات، التشغيل) |
| [`prx auth`](#auth) | إدارة ملفات مصادقة OAuth (تسجيل الدخول، التحديث، تسجيل الخروج) |
| [`prx config`](#config) | عمليات الإعدادات (المخطط، التقسيم، الدمج، القراءة، الكتابة) |
| [`prx doctor`](#doctor) | تشخيصات النظام (صحة الخادم، حالة القنوات، توفر النماذج) |
| [`prx service`](#service) | إدارة خدمة systemd/OpenRC (تثبيت، تشغيل، إيقاف، الحالة) |
| [`prx skills`](#skills) | إدارة المهارات (عرض، تثبيت، إزالة) |
| `prx status` | لوحة معلومات حالة النظام |
| `prx models refresh` | تحديث كتالوجات نماذج المزودين |
| `prx providers` | عرض جميع مزودي النماذج اللغوية المدعومين |
| `prx completions` | توليد الإكمال التلقائي للصدفة (bash، zsh، fish) |

## أمثلة سريعة

```bash
# الإعداد لأول مرة
prx onboard

# بدء محادثة تفاعلية
prx chat

# استعلام لدورة واحدة (قابل للبرمجة)
echo "Summarize this file" | prx agent -f report.pdf

# تشغيل الخادم مع جميع الخدمات
prx daemon

# فحص صحة النظام
prx doctor
```

## الإكمال التلقائي للصدفة

أنشئ ملفات الإكمال التلقائي لصدفتك وأضفها إلى ملف التهيئة:

```bash
# Bash
prx completions bash > ~/.local/share/bash-completion/completions/prx

# Zsh
prx completions zsh > ~/.zfunc/_prx

# Fish
prx completions fish > ~/.config/fish/completions/prx.fish
```

## متغيرات البيئة

يحترم PRX متغيرات البيئة التالية (تتجاوز قيم ملف الإعدادات):

| المتغير | الوصف |
|---------|-------|
| `PRX_CONFIG` | مسار ملف الإعدادات (مثل `--config`) |
| `PRX_LOG` | مستوى السجل (مثل `--log-level`) |
| `PRX_DATA_DIR` | مجلد البيانات (افتراضي: `~/.local/share/prx`) |
| `ANTHROPIC_API_KEY` | مفتاح API لمزود Anthropic |
| `OPENAI_API_KEY` | مفتاح API لمزود OpenAI |
| `GOOGLE_API_KEY` | مفتاح API لمزود Google Gemini |

## ذو صلة

- [نظرة عامة على الإعدادات](/ar/prx/config/) -- تنسيق ملف الإعدادات وخياراته
- [البدء](/ar/prx/getting-started/installation) -- تعليمات التثبيت
- [استكشاف الأخطاء](/ar/prx/troubleshooting/) -- الأخطاء الشائعة وحلولها

---

## prx onboard {#onboard}

شغّل معالج الإعداد لضبط PRX للاستخدام الأول. يرشدك المعالج عبر اختيار المزود وإعداد مفتاح API وضبط القنوات والتفضيلات الأساسية.

### الاستخدام

```bash
prx onboard [OPTIONS]
```

### الخيارات

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--quick` | `-q` | `false` | الوضع السريع -- أسئلة قليلة، إعدادات افتراضية معقولة |
| `--provider` | `-P` | | اختيار مسبق للمزود (تجاوز خطوة اختيار المزود) |
| `--config` | `-c` | `~/.config/prx/config.toml` | مسار ملف الإعدادات الناتج |
| `--force` | `-f` | `false` | الكتابة فوق ملف الإعدادات الحالي |
| `--non-interactive` | | `false` | الوضع غير التفاعلي (يتطلب `--provider` ومتغيرات البيئة للمفاتيح) |

### خطوات المعالج

يرشدك المعالج التفاعلي عبر الخطوات التالية:

1. **اختيار المزود** -- اختر مزود النماذج اللغوية الأساسي (Anthropic، OpenAI، Ollama، إلخ.)
2. **ضبط مفتاح API** -- أدخل وتحقق من مفتاح API
3. **اختيار النموذج** -- اختر نموذجًا افتراضيًا من المزود المختار
4. **إعداد القنوات** (اختياري) -- اضبط قناة مراسلة واحدة أو أكثر
5. **واجهة الذاكرة** -- اختر مكان تخزين ذاكرة المحادثة (markdown، SQLite، PostgreSQL)
6. **الأمان** -- إعداد رمز الاقتران وتفضيلات صندوق الرمل
7. **مراجعة الإعدادات** -- معاينة الإعدادات المولّدة والتأكيد

### أمثلة

```bash
# المعالج التفاعلي الكامل
prx onboard

# إعداد سريع مع Anthropic
prx onboard --quick --provider anthropic

# غير تفاعلي (مفتاح API من متغير البيئة)
export ANTHROPIC_API_KEY="sk-ant-..."
prx onboard --non-interactive --provider anthropic

# كتابة الإعدادات في مسار مخصص
prx onboard --config /etc/prx/config.toml

# إعادة تشغيل المعالج (الكتابة فوق الإعدادات الحالية)
prx onboard --force
```

### الوضع السريع

يتجاوز الوضع السريع (`--quick`) الخطوات الاختيارية ويستخدم إعدادات افتراضية معقولة:

- واجهة الذاكرة: SQLite
- الأمان: صندوق الرمل مفعّل، لا حاجة للاقتران
- القنوات: لا شيء (أضف لاحقًا باستخدام `prx channel add`)
- التطور: معطّل (فعّله لاحقًا في الإعدادات)

هذه أسرع طريقة للحصول على إعدادات عاملة:

```bash
prx onboard --quick --provider ollama
```

### ما بعد الإعداد

بعد اكتمال الإعداد الأولي، يمكنك:

```bash
# التحقق من الإعدادات
prx doctor

# بدء المحادثة
prx chat

# إضافة المزيد من القنوات
prx channel add

# تشغيل الخادم الكامل
prx daemon
```

### ذو صلة

- [البدء](/ar/prx/getting-started/quickstart) -- دليل البدء السريع
- [نظرة عامة على الإعدادات](/ar/prx/config/) -- تنسيق ملف الإعدادات وخياراته
- [prx config](#config) -- تعديل الإعدادات بعد الإعداد الأولي
- [prx channel](#channel) -- إضافة قنوات بعد الإعداد الأولي

---

## prx agent {#agent}

تنفيذ تفاعل لدورة واحدة مع النموذج اللغوي. يعالج الوكيل مطالبة واحدة ويعيد الاستجابة ويخرج. مصمم للبرمجة والأنابيب والتكامل مع أدوات أخرى.

### الاستخدام

```bash
prx agent [OPTIONS] [PROMPT]
```

إذا لم تُحدد `PROMPT`، يُقرأ الإدخال من stdin.

### الخيارات

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--provider` | `-P` | الافتراضي من الإعدادات | مزود النماذج اللغوية المستخدم |
| `--model` | `-m` | الافتراضي من المزود | معرّف النموذج |
| `--system` | `-s` | | مطالبة نظام مخصصة |
| `--file` | `-f` | | إرفاق ملف بسياق المطالبة |
| `--no-tools` | | `false` | تعطيل استخدام الأدوات |
| `--no-memory` | | `false` | تعطيل قراءة وكتابة الذاكرة |
| `--json` | `-j` | `false` | المخرج بتنسيق JSON الخام |
| `--temperature` | `-t` | الافتراضي من المزود | درجة حرارة العينات (0.0 - 2.0) |
| `--max-tokens` | | الافتراضي من المزود | الحد الأقصى لرموز الاستجابة |
| `--timeout` | | `120` | المهلة بالثواني |

### أمثلة

```bash
# سؤال بسيط
prx agent "What is the capital of France?"

# تمرير محتوى للتحليل عبر الأنبوب
cat error.log | prx agent "Summarize these errors"

# إرفاق ملف
prx agent -f report.pdf "Summarize the key findings"

# استخدام نموذج محدد
prx agent -P anthropic -m claude-sonnet-4-20250514 "Explain quantum entanglement"

# مخرج JSON للبرمجة
prx agent --json "List 5 programming languages" | jq '.content'

# التسلسل مع أوامر أخرى
git diff HEAD~1 | prx agent "Write a commit message for this diff"
```

### الإدخال القياسي مقابل الوسيط

يمكن تقديم المطالبة كوسيط موضعي أو عبر stdin. عند تواجد كليهما، يتم دمجهما (محتوى stdin أولاً، ثم الوسيط كتعليمات).

```bash
# وسيط فقط
prx agent "Hello"

# stdin فقط
echo "Hello" | prx agent

# كلاهما: stdin كسياق، الوسيط كتعليمات
cat data.csv | prx agent "Find anomalies in this dataset"
```

### مرفقات الملفات

تضيف الراية `--file` محتوى الملف إلى سياق المطالبة. يمكن إرفاق ملفات متعددة:

```bash
prx agent -f src/main.rs -f src/lib.rs "Review this code for bugs"
```

تشمل أنواع الملفات المدعومة الملفات النصية وPDF والصور (للنماذج التي تدعم الرؤية) وتنسيقات المستندات الشائعة.

### رموز الخروج

| الرمز | المعنى |
|-------|--------|
| `0` | نجاح |
| `1` | خطأ عام (إعدادات غير صالحة، فشل في الشبكة) |
| `2` | تجاوز المهلة |
| `3` | خطأ من المزود (تجاوز حد الطلبات، فشل المصادقة) |

### ذو صلة

- [prx chat](#chat) -- محادثة تفاعلية متعددة الدورات
- [نظرة عامة على المزودين](/ar/prx/providers/) -- مزودو النماذج اللغوية المدعومون
- [نظرة عامة على الأدوات](/ar/prx/tools/) -- الأدوات المتاحة أثناء تنفيذ الوكيل

---

## prx chat {#chat}

ابدأ جلسة محادثة تفاعلية في الطرفية مع بث الاستجابات وسجل المحادثة والوصول الكامل للأدوات.

### الاستخدام

```bash
prx chat [OPTIONS]
```

### الخيارات

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--provider` | `-P` | الافتراضي من الإعدادات | مزود النماذج اللغوية المستخدم (مثل `anthropic`، `openai`، `ollama`) |
| `--model` | `-m` | الافتراضي من المزود | معرّف النموذج (مثل `claude-sonnet-4-20250514`، `gpt-4o`) |
| `--system` | `-s` | | مطالبة نظام مخصصة (تتجاوز الإعدادات) |
| `--session` | `-S` | جلسة جديدة | استئناف جلسة مسمّاة |
| `--no-tools` | | `false` | تعطيل استخدام الأدوات لهذه الجلسة |
| `--no-memory` | | `false` | تعطيل قراءة وكتابة الذاكرة |
| `--no-stream` | | `false` | انتظار الاستجابة الكاملة بدلاً من البث |
| `--max-turns` | | بلا حد | الحد الأقصى لدورات المحادثة قبل الخروج التلقائي |
| `--temperature` | `-t` | الافتراضي من المزود | درجة حرارة العينات (0.0 - 2.0) |

### عناصر التحكم التفاعلية

داخل جلسة المحادثة، تتوفر اختصارات لوحة المفاتيح التالية:

| المفتاح | الإجراء |
|---------|---------|
| `Enter` | إرسال الرسالة |
| `Shift+Enter` أو `\` ثم `Enter` | سطر جديد (إدخال متعدد الأسطر) |
| `Up` / `Down` | التنقل في سجل الرسائل |
| `Ctrl+C` | إلغاء التوليد الحالي |
| `Ctrl+D` | الخروج من جلسة المحادثة |
| `Ctrl+L` | مسح الشاشة |

### أوامر الشرطة المائلة

اكتب هذه الأوامر مباشرة في حقل إدخال المحادثة:

| الأمر | الوصف |
|-------|-------|
| `/help` | عرض الأوامر المتاحة |
| `/model <name>` | تبديل النموذج أثناء الجلسة |
| `/provider <name>` | تبديل المزود أثناء الجلسة |
| `/system <prompt>` | تحديث مطالبة النظام |
| `/clear` | مسح سجل المحادثة |
| `/save [name]` | حفظ الجلسة الحالية |
| `/load <name>` | تحميل جلسة محفوظة |
| `/sessions` | عرض الجلسات المحفوظة |
| `/tools` | عرض الأدوات المتاحة |
| `/exit` | الخروج من المحادثة |

### أمثلة

```bash
# البدء بالإعدادات الافتراضية
prx chat

# استخدام نموذج محدد
prx chat --provider anthropic --model claude-sonnet-4-20250514

# استئناف جلسة سابقة
prx chat --session project-planning

# سؤال سريع مع نموذج محلي
prx chat --provider ollama --model llama3

# تحديد 10 دورات (مفيد لسير العمل المبرمج)
prx chat --max-turns 10
```

### إدارة الجلسات

تُحفظ جلسات المحادثة تلقائيًا عند الخروج. كل جلسة تسجّل:

- رسائل المحادثة (المستخدم + المساعد)
- استدعاءات الأدوات ونتائجها
- المزود والنموذج المستخدم
- الطابع الزمني والمدة

تُخزّن الجلسات في مجلد بيانات PRX (`~/.local/share/prx/sessions/` افتراضيًا).

```bash
# عرض جميع الجلسات
prx chat --session ""  # اسم فارغ يعرض الجلسات

# الاستئناف بالاسم
prx chat --session my-project
```

### الإدخال متعدد الأسطر

للمطالبات الأطول، استخدم وضع الأسطر المتعددة. اضغط `Shift+Enter` لإدراج سطر جديد دون الإرسال. يتغير مؤشر المطالبة من `>` إلى `...` لإظهار أنك في وضع الأسطر المتعددة.

بدلاً من ذلك، مرّر الإدخال من ملف:

```bash
# تُفتح المحادثة تفاعليًا مع محتوى الملف كرسالة أولى
prx chat < prompt.txt
```

### تجاوز المزود والنموذج

تتجاوز رايتا `--provider` و`--model` الإعدادات الافتراضية من ملف الإعدادات طوال الجلسة. يمكنك أيضًا التبديل أثناء الجلسة باستخدام أوامر الشرطة المائلة.

```bash
# البدء مع OpenAI، التبديل إلى Anthropic أثناء المحادثة
prx chat --provider openai
# في المحادثة: /provider anthropic
# في المحادثة: /model claude-sonnet-4-20250514
```

### ذو صلة

- [prx agent](#agent) -- وضع الدورة الواحدة غير التفاعلي
- [نظرة عامة على المزودين](/ar/prx/providers/) -- مزودو النماذج اللغوية المدعومون
- [نظرة عامة على الذاكرة](/ar/prx/memory/) -- كيف تعمل الذاكرة في المحادثات
- [نظرة عامة على الأدوات](/ar/prx/tools/) -- الأدوات المتاحة أثناء المحادثة

---

## prx daemon {#daemon}

تشغيل بيئة PRX الكاملة. تدير عملية الخادم جميع الأنظمة الفرعية طويلة التشغيل: بوابة HTTP/WebSocket، واتصالات قنوات المراسلة، ومجدول المهام الدورية، ومحرك التطور الذاتي.

### الاستخدام

```bash
prx daemon [OPTIONS]
```

### الخيارات

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--config` | `-c` | `~/.config/prx/config.toml` | مسار ملف الإعدادات |
| `--port` | `-p` | `3120` | منفذ الاستماع للبوابة |
| `--host` | `-H` | `127.0.0.1` | عنوان الربط للبوابة |
| `--log-level` | `-l` | `info` | مستوى تفصيل السجل: `trace`، `debug`، `info`، `warn`، `error` |
| `--no-evolution` | | `false` | تعطيل محرك التطور الذاتي |
| `--no-cron` | | `false` | تعطيل مجدول المهام الدورية |
| `--no-gateway` | | `false` | تعطيل بوابة HTTP/WS |
| `--pid-file` | | | كتابة معرف العملية (PID) في الملف المحدد |

### ما يشغّله الخادم

عند التشغيل، يبدأ `prx daemon` الأنظمة الفرعية التالية بالترتيب:

1. **محمّل الإعدادات** -- يقرأ ويتحقق من ملف الإعدادات
2. **واجهة الذاكرة** -- يتصل بمخزن الذاكرة المضبوط (markdown أو SQLite أو PostgreSQL)
3. **خادم البوابة** -- يشغّل خادم HTTP/WebSocket على المضيف والمنفذ المضبوطين
4. **مدير القنوات** -- يربط جميع قنوات المراسلة المفعّلة (Telegram، Discord، Slack، إلخ.)
5. **مجدول المهام الدورية** -- يحمّل وينشّط المهام المجدولة
6. **محرك التطور الذاتي** -- يشغّل أنبوب التطور L1/L2/L3 (إذا كان مفعّلًا)

### أمثلة

```bash
# التشغيل بالإعدادات الافتراضية
prx daemon

# الربط على جميع الواجهات بمنفذ 8080
prx daemon --host 0.0.0.0 --port 8080

# التشغيل مع تسجيل مفصل
prx daemon --log-level debug

# التشغيل بدون تطور (مفيد للتصحيح)
prx daemon --no-evolution

# استخدام ملف إعدادات مخصص
prx daemon --config /etc/prx/production.toml
```

### الإشارات

يستجيب الخادم لإشارات Unix للتحكم أثناء التشغيل:

| الإشارة | السلوك |
|---------|--------|
| `SIGHUP` | إعادة تحميل ملف الإعدادات دون إعادة التشغيل. يتم مواءمة القنوات والمهام الدورية مع الإعدادات الجديدة. |
| `SIGTERM` | إيقاف تشغيل سلس. يُنهي الطلبات الجارية، ويفصل القنوات بشكل نظيف، ويُفرغ عمليات الكتابة المعلقة في الذاكرة. |
| `SIGINT` | مثل `SIGTERM` (Ctrl+C). |

```bash
# إعادة تحميل الإعدادات دون إعادة التشغيل
kill -HUP $(cat /var/run/prx.pid)

# إيقاف تشغيل سلس
kill -TERM $(cat /var/run/prx.pid)
```

### التشغيل كخدمة systemd

الطريقة الموصى بها لتشغيل الخادم في الإنتاج هي عبر systemd. استخدم [`prx service install`](#service) لإنشاء وتثبيت ملف الوحدة تلقائيًا، أو أنشئه يدويًا:

```ini
[Unit]
Description=PRX AI Agent Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
ExecStart=/usr/local/bin/prx daemon --config /etc/prx/config.toml
ExecReload=/bin/kill -HUP $MAINPID
Restart=on-failure
RestartSec=5
User=prx
Group=prx
RuntimeDirectory=prx
StateDirectory=prx

# التقوية الأمنية
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/var/lib/prx /var/log/prx

[Install]
WantedBy=multi-user.target
```

```bash
# تثبيت وتشغيل الخدمة
prx service install
prx service start

# أو يدويًا
sudo systemctl enable --now prx
```

### التسجيل

يسجّل الخادم على stderr افتراضيًا. في بيئة systemd، تُلتقط السجلات بواسطة journal:

```bash
# متابعة سجلات الخادم
journalctl -u prx -f

# عرض سجلات الساعة الأخيرة
journalctl -u prx --since "1 hour ago"
```

عيّن التسجيل المنظم بتنسيق JSON بإضافة `log_format = "json"` إلى ملف الإعدادات للتكامل مع مجمّعات السجلات.

### فحص السلامة

أثناء تشغيل الخادم، استخدم [`prx doctor`](#doctor) أو استعلم نقطة نهاية سلامة البوابة:

```bash
# تشخيصات سطر الأوامر
prx doctor

# نقطة نهاية HTTP للسلامة
curl http://127.0.0.1:3120/health
```

### ذو صلة

- [prx gateway](#gateway) -- بوابة مستقلة بدون قنوات أو مهام دورية
- [prx service](#service) -- إدارة خدمة systemd/OpenRC
- [prx doctor](#doctor) -- تشخيصات الخادم
- [نظرة عامة على الإعدادات](/ar/prx/config/) -- مرجع ملف الإعدادات
- [نظرة عامة على التطور الذاتي](/ar/prx/self-evolution/) -- تفاصيل محرك التطور

---

## prx gateway {#gateway}

تشغيل خادم بوابة HTTP/WebSocket كعملية مستقلة. على عكس [`prx daemon`](#daemon)، يشغّل هذا الأمر البوابة فقط -- بدون قنوات أو مجدول مهام دورية أو محرك تطور.

هذا مفيد لعمليات النشر حيث تريد كشف واجهة PRX البرمجية بدون الخادم الكامل، أو عند تشغيل القنوات والجدولة كعمليات منفصلة.

### الاستخدام

```bash
prx gateway [OPTIONS]
```

### الخيارات

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--config` | `-c` | `~/.config/prx/config.toml` | مسار ملف الإعدادات |
| `--port` | `-p` | `3120` | منفذ الاستماع |
| `--host` | `-H` | `127.0.0.1` | عنوان الربط |
| `--log-level` | `-l` | `info` | مستوى تفصيل السجل: `trace`، `debug`، `info`، `warn`، `error` |
| `--cors-origin` | | `*` | أصول CORS المسموح بها (مفصولة بفواصل) |
| `--tls-cert` | | | مسار ملف شهادة TLS |
| `--tls-key` | | | مسار ملف المفتاح الخاص لـ TLS |

### نقاط النهاية

تكشف البوابة مجموعات نقاط النهاية التالية:

| المسار | الطريقة | الوصف |
|--------|---------|-------|
| `/health` | GET | فحص السلامة (يعيد `200 OK`) |
| `/api/v1/chat` | POST | إرسال رسالة محادثة |
| `/api/v1/chat/stream` | POST | إرسال رسالة محادثة (بث SSE) |
| `/api/v1/sessions` | GET, POST | إدارة الجلسات |
| `/api/v1/sessions/:id` | GET, DELETE | عمليات الجلسة الفردية |
| `/api/v1/tools` | GET | عرض الأدوات المتاحة |
| `/api/v1/memory` | GET, POST | عمليات الذاكرة |
| `/ws` | WS | نقطة نهاية WebSocket للاتصال الفوري |
| `/webhooks/:channel` | POST | مستقبل webhook الوارد للقنوات |

راجع [واجهة HTTP للبوابة](/ar/prx/gateway/#http-api) و[WebSocket للبوابة](/ar/prx/gateway/#websocket) للتوثيق الكامل لواجهة API.

### أمثلة

```bash
# التشغيل على المنفذ الافتراضي
prx gateway

# الربط على جميع الواجهات بمنفذ 8080
prx gateway --host 0.0.0.0 --port 8080

# مع TLS
prx gateway --tls-cert /etc/prx/cert.pem --tls-key /etc/prx/key.pem

# تقييد CORS
prx gateway --cors-origin "https://app.example.com,https://admin.example.com"

# تسجيل مفصل
prx gateway --log-level debug
```

### خلف وكيل عكسي

في الإنتاج، ضع البوابة خلف وكيل عكسي (Nginx، Caddy، إلخ.) لإنهاء TLS وموازنة الحمل:

```
# مثال Caddy
api.example.com {
    reverse_proxy localhost:3120
}
```

```nginx
# مثال Nginx
server {
    listen 443 ssl;
    server_name api.example.com;

    location / {
        proxy_pass http://127.0.0.1:3120;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

### الإشارات

| الإشارة | السلوك |
|---------|--------|
| `SIGHUP` | إعادة تحميل الإعدادات |
| `SIGTERM` | إيقاف تشغيل سلس (إنهاء الطلبات الجارية) |

### ذو صلة

- [prx daemon](#daemon) -- بيئة التشغيل الكاملة (بوابة + قنوات + مهام دورية + تطور)
- [نظرة عامة على البوابة](/ar/prx/gateway/) -- بنية البوابة
- [واجهة HTTP للبوابة](/ar/prx/gateway/#http-api) -- مرجع واجهة REST API
- [WebSocket للبوابة](/ar/prx/gateway/#websocket) -- بروتوكول WebSocket

---

## prx channel {#channel}

إدارة قنوات المراسلة التي يتصل بها PRX. القنوات هي الجسور بين منصات المراسلة (Telegram، Discord، Slack، إلخ.) وبيئة تشغيل وكيل PRX.

### الاستخدام

```bash
prx channel <SUBCOMMAND> [OPTIONS]
```

### الأوامر الفرعية

#### `prx channel list`

عرض جميع القنوات المضبوطة وحالتها الحالية.

```bash
prx channel list [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--json` | `-j` | `false` | المخرج بتنسيق JSON |
| `--verbose` | `-v` | `false` | عرض معلومات الاتصال التفصيلية |

**مثال على المخرج:**

```
 Name         Type       Status      Uptime
 telegram-main  telegram   connected   3d 14h
 discord-dev    discord    connected   3d 14h
 slack-team     slack      error       --
 cli            cli        stopped     --
```

#### `prx channel add`

إضافة إعدادات قناة جديدة تفاعليًا أو من الرايات.

```bash
prx channel add [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--type` | `-t` | | نوع القناة (مثل `telegram`، `discord`، `slack`) |
| `--name` | `-n` | يُنشأ تلقائيًا | اسم العرض للقناة |
| `--token` | | | رمز البوت أو مفتاح API |
| `--enabled` | | `true` | تفعيل القناة فورًا |
| `--interactive` | `-i` | `true` | استخدام المعالج التفاعلي |

```bash
# الوضع التفاعلي (إرشادات موجّهة)
prx channel add

# غير تفاعلي مع الرايات
prx channel add --type telegram --name my-bot --token "123456:ABC-DEF"
```

#### `prx channel remove`

إزالة إعدادات قناة.

```bash
prx channel remove <NAME> [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--force` | `-f` | `false` | تجاوز طلب التأكيد |

```bash
prx channel remove slack-team
prx channel remove slack-team --force
```

#### `prx channel start`

تشغيل (أو إعادة تشغيل) قناة محددة دون إعادة تشغيل الخادم.

```bash
prx channel start <NAME>
```

```bash
# إعادة تشغيل قناة بها خطأ
prx channel start slack-team
```

يرسل هذا الأمر رسالة تحكم إلى الخادم العامل. يجب أن يكون الخادم قيد التشغيل لكي يعمل هذا الأمر.

#### `prx channel doctor`

تشغيل تشخيصات على اتصالات القنوات. يفحص صحة الرمز واتصال الشبكة وعناوين URL الخاصة بالـ webhook والصلاحيات.

```bash
prx channel doctor [NAME]
```

إذا لم يُحدد `NAME`، يتم فحص جميع القنوات.

```bash
# فحص جميع القنوات
prx channel doctor

# فحص قناة محددة
prx channel doctor telegram-main
```

**مثال على المخرج:**

```
 telegram-main
   Token valid ...................... OK
   API reachable ................... OK
   Webhook URL configured ......... OK
   Bot permissions ................. OK (read, send, edit, delete)

 slack-team
   Token valid ...................... OK
   API reachable ................... FAIL (timeout after 5s)
   Suggestion: Check network connectivity or Slack API status
```

### أمثلة

```bash
# سير العمل الكامل: إضافة، تحقق، تشغيل
prx channel add --type discord --name dev-server --token "MTIz..."
prx channel doctor dev-server
prx channel start dev-server

# عرض القنوات بتنسيق JSON للبرمجة
prx channel list --json | jq '.[] | select(.status == "error")'
```

### ذو صلة

- [نظرة عامة على القنوات](/ar/prx/channels/) -- توثيق القنوات التفصيلي
- [prx daemon](#daemon) -- الخادم الذي يشغّل اتصالات القنوات
- [prx doctor](#doctor) -- تشخيصات النظام الكاملة بما في ذلك القنوات

---

## prx cron {#cron}

إدارة المهام المجدولة التي تُنفَّذ على مجدول المهام الدورية في PRX. يمكن للمهام الدورية تشغيل مطالبات النماذج اللغوية أو أوامر الصدفة أو استدعاءات الأدوات وفق جدول محدد.

### الاستخدام

```bash
prx cron <SUBCOMMAND> [OPTIONS]
```

### الأوامر الفرعية

#### `prx cron list`

عرض جميع المهام الدورية المضبوطة وحالتها.

```bash
prx cron list [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--json` | `-j` | `false` | المخرج بتنسيق JSON |
| `--verbose` | `-v` | `false` | عرض تفاصيل المهمة الكاملة بما في ذلك تعبير الجدولة |

**مثال على المخرج:**

```
 ID   Name               Schedule       Status    Last Run           Next Run
 1    daily-summary      0 9 * * *      active    2026-03-20 09:00   2026-03-21 09:00
 2    backup-memory      0 */6 * * *    active    2026-03-21 06:00   2026-03-21 12:00
 3    weekly-report      0 10 * * 1     paused    2026-03-17 10:00   --
```

#### `prx cron add`

إضافة مهمة دورية جديدة.

```bash
prx cron add [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--name` | `-n` | مطلوب | اسم المهمة |
| `--schedule` | `-s` | مطلوب | تعبير cron (5 أو 6 حقول) |
| `--prompt` | `-p` | | مطالبة النموذج اللغوي للتنفيذ |
| `--command` | `-c` | | أمر صدفة للتنفيذ |
| `--channel` | | | القناة لإرسال المخرج إليها |
| `--provider` | `-P` | الافتراضي من الإعدادات | مزود النماذج اللغوية لمهام المطالبات |
| `--model` | `-m` | الافتراضي من المزود | النموذج لمهام المطالبات |
| `--enabled` | | `true` | تفعيل المهمة فورًا |

يجب تقديم إما `--prompt` أو `--command`.

```bash
# جدولة ملخص يومي
prx cron add \
  --name "daily-summary" \
  --schedule "0 9 * * *" \
  --prompt "Summarize the most important news today" \
  --channel telegram-main

# جدولة أمر نسخ احتياطي
prx cron add \
  --name "backup-memory" \
  --schedule "0 */6 * * *" \
  --command "prx memory export --format json > /backup/memory-$(date +%Y%m%d%H%M).json"

# تقرير أسبوعي كل يوم اثنين الساعة 10 صباحًا
prx cron add \
  --name "weekly-report" \
  --schedule "0 10 * * 1" \
  --prompt "Generate a weekly activity report from memory" \
  --channel slack-team
```

#### `prx cron remove`

إزالة مهمة دورية بالمعرف أو الاسم.

```bash
prx cron remove <ID|NAME> [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--force` | `-f` | `false` | تجاوز طلب التأكيد |

```bash
prx cron remove daily-summary
prx cron remove 1 --force
```

#### `prx cron pause`

إيقاف مهمة دورية مؤقتًا. تبقى المهمة مضبوطة لكنها لن تُنفَّذ حتى يتم استئنافها.

```bash
prx cron pause <ID|NAME>
```

```bash
prx cron pause weekly-report
```

#### `prx cron resume`

استئناف مهمة دورية متوقفة.

```bash
prx cron resume <ID|NAME>
```

```bash
prx cron resume weekly-report
```

### تنسيق تعبير Cron

يستخدم PRX تعبيرات cron القياسية ذات 5 حقول:

```
 ┌───────── الدقيقة (0-59)
 │ ┌───────── الساعة (0-23)
 │ │ ┌───────── يوم الشهر (1-31)
 │ │ │ ┌───────── الشهر (1-12)
 │ │ │ │ ┌───────── يوم الأسبوع (0-7، 0 و7 = الأحد)
 │ │ │ │ │
 * * * * *
```

أمثلة شائعة:

| التعبير | الوصف |
|---------|-------|
| `0 9 * * *` | كل يوم الساعة 9:00 صباحًا |
| `*/15 * * * *` | كل 15 دقيقة |
| `0 */6 * * *` | كل 6 ساعات |
| `0 10 * * 1` | كل يوم اثنين الساعة 10:00 صباحًا |
| `0 0 1 * *` | أول يوم من كل شهر عند منتصف الليل |

### ذو صلة

- [نظرة عامة على الجدولة](/ar/prx/cron/) -- بنية cron ونبضات القلب
- [مهام Cron](/ar/prx/cron/#tasks) -- أنواع المهام وتفاصيل التنفيذ
- [prx daemon](#daemon) -- الخادم الذي يشغّل مجدول المهام الدورية

---

## prx evolution {#evolution}

فحص والتحكم في محرك التطور الذاتي. يدعم PRX ثلاثة مستويات من التطور المستقل: الطبقة الأولى (الذاكرة)، الطبقة الثانية (المطالبات)، والطبقة الثالثة (الاستراتيجيات). يتيح لك هذا الأمر التحقق من حالة التطور ومراجعة السجل وتحديث الإعدادات وتشغيل دورات تطور يدوية.

### الاستخدام

```bash
prx evolution <SUBCOMMAND> [OPTIONS]
```

### الأوامر الفرعية

#### `prx evolution status`

عرض الحالة الحالية لمحرك التطور.

```bash
prx evolution status [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--json` | `-j` | `false` | المخرج بتنسيق JSON |

**مثال على المخرج:**

```
 Evolution Engine Status
 ───────────────────────
 Engine:    running
 L1 Memory:    enabled   (last: 2h ago, next: in 4h)
 L2 Prompt:    enabled   (last: 1d ago, next: in 23h)
 L3 Strategy:  disabled
 Total cycles: 142
 Rollbacks:    3
```

#### `prx evolution history`

عرض سجل التطور.

```bash
prx evolution history [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--limit` | `-n` | `20` | عدد المدخلات المعروضة |
| `--level` | `-l` | الكل | التصفية حسب المستوى: `l1`، `l2`، `l3` |
| `--json` | `-j` | `false` | المخرج بتنسيق JSON |

```bash
# عرض آخر 10 تطورات من الطبقة الثانية
prx evolution history --limit 10 --level l2
```

**مثال على المخرج:**

```
 Time                Level  Action                          Status
 2026-03-21 08:00    L1     memory consolidation            success
 2026-03-20 20:00    L1     memory consolidation            success
 2026-03-20 09:00    L2     prompt refinement (system)      success
 2026-03-19 14:22    L2     prompt refinement (tool-use)    rolled back
```

#### `prx evolution config`

عرض أو تحديث إعدادات التطور.

```bash
prx evolution config [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--set` | | | تعيين قيمة إعداد (مثل `--set l1.enabled=true`) |
| `--json` | `-j` | `false` | المخرج بتنسيق JSON |

```bash
# عرض الإعدادات الحالية
prx evolution config

# تفعيل تطور استراتيجيات الطبقة الثالثة
prx evolution config --set l3.enabled=true

# تعيين فاصل الطبقة الأولى إلى ساعتين
prx evolution config --set l1.interval=7200
```

#### `prx evolution trigger`

تشغيل دورة تطور يدويًا.

```bash
prx evolution trigger [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--level` | `-l` | `l1` | مستوى التطور المراد تشغيله: `l1`، `l2`، `l3` |
| `--dry-run` | | `false` | معاينة التطور دون تطبيق التغييرات |

```bash
# تشغيل تطور ذاكرة الطبقة الأولى
prx evolution trigger --level l1

# معاينة تطور مطالبات الطبقة الثانية
prx evolution trigger --level l2 --dry-run
```

### مستويات التطور

| المستوى | الهدف | الوصف |
|---------|-------|-------|
| **الطبقة الأولى** | الذاكرة | تجميع وإزالة التكرار وتنظيم مدخلات الذاكرة |
| **الطبقة الثانية** | المطالبات | تحسين مطالبات النظام وتعليمات استخدام الأدوات بناءً على أنماط التفاعل |
| **الطبقة الثالثة** | الاستراتيجيات | تكييف الاستراتيجيات السلوكية عالية المستوى (يتطلب تفعيلاً صريحًا) |

جميع تغييرات التطور قابلة للعكس. يحتفظ المحرك بسجل تراجع ويعكس التغييرات تلقائيًا التي تسبب تدهورًا في الأداء.

### ذو صلة

- [نظرة عامة على التطور الذاتي](/ar/prx/self-evolution/) -- البنية والمفاهيم
- [الطبقة الأولى: تطور الذاكرة](/ar/prx/self-evolution/#l1-memory) -- تفاصيل تجميع الذاكرة
- [الطبقة الثانية: تطور المطالبات](/ar/prx/self-evolution/#l2-prompt) -- أنبوب تحسين المطالبات
- [الطبقة الثالثة: تطور الاستراتيجيات](/ar/prx/self-evolution/#l3-strategy) -- تكييف الاستراتيجيات
- [سلامة التطور](/ar/prx/self-evolution/pipeline#safety) -- آليات التراجع والسلامة

---

## prx auth {#auth}

إدارة ملفات مصادقة OAuth. يستخدم PRX تدفقات OAuth2 للمزودين والخدمات التي تدعمها (GitHub Copilot، Google Gemini، إلخ.). تخزّن ملفات المصادقة الرموز بأمان في مخزن أسرار PRX.

### الاستخدام

```bash
prx auth <SUBCOMMAND> [OPTIONS]
```

### الأوامر الفرعية

#### `prx auth login`

المصادقة مع مزود أو خدمة.

```bash
prx auth login [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--provider` | `-P` | | المزود للمصادقة معه (مثل `github-copilot`، `google-gemini`) |
| `--profile` | | `default` | ملف تعريف مسمّى لحسابات متعددة |
| `--browser` | | `true` | فتح المتصفح لتدفق OAuth |
| `--device-code` | | `false` | استخدام تدفق رمز الجهاز (للبيئات بدون واجهة رسومية) |

```bash
# تسجيل الدخول إلى GitHub Copilot
prx auth login --provider github-copilot

# تدفق رمز الجهاز (بدون متصفح)
prx auth login --provider github-copilot --device-code

# تسجيل الدخول بملف تعريف مسمّى
prx auth login --provider google-gemini --profile work
```

تدفق تسجيل الدخول:

1. يفتح PRX متصفحًا (أو يعرض رمز جهاز) لصفحة موافقة OAuth الخاصة بالمزود
2. تقوم بتفويض PRX في المتصفح
3. يستقبل PRX رموز الوصول والتحديث ويخزّنها بأمان
4. يُستخدم الرمز تلقائيًا في استدعاءات API اللاحقة

#### `prx auth refresh`

تحديث رمز وصول منتهي الصلاحية يدويًا.

```bash
prx auth refresh [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--provider` | `-P` | الكل | المزود المراد تحديثه (يحدّث الكل إذا لم يُحدد) |
| `--profile` | | `default` | ملف التعريف المسمّى للتحديث |

```bash
# تحديث رموز جميع المزودين
prx auth refresh

# تحديث مزود محدد
prx auth refresh --provider github-copilot
```

::: tip
يحدث تحديث الرمز تلقائيًا أثناء التشغيل العادي. استخدم هذا الأمر فقط عند استكشاف مشاكل المصادقة.
:::

#### `prx auth logout`

إزالة بيانات الاعتماد المخزّنة لمزود.

```bash
prx auth logout [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--provider` | `-P` | | المزود لتسجيل الخروج منه (مطلوب) |
| `--profile` | | `default` | ملف التعريف المسمّى لتسجيل الخروج |
| `--all` | | `false` | تسجيل الخروج من جميع المزودين والملفات |

```bash
# تسجيل الخروج من GitHub Copilot
prx auth logout --provider github-copilot

# تسجيل الخروج من كل شيء
prx auth logout --all
```

### ملفات تعريف المصادقة

تسمح ملفات التعريف بحسابات متعددة لنفس المزود. هذا مفيد عندما يكون لديك حسابات عمل وشخصية منفصلة.

```bash
# تسجيل الدخول بحسابين مختلفين لـ Google
prx auth login --provider google-gemini --profile personal
prx auth login --provider google-gemini --profile work

# استخدام ملف تعريف محدد في المحادثة
prx chat --provider google-gemini  # يستخدم ملف التعريف "default"
```

عيّن ملف التعريف النشط لكل مزود في ملف الإعدادات:

```toml
[providers.google-gemini]
auth_profile = "work"
```

### تخزين الرموز

تُشفَّر الرموز باستخدام خوارزمية ChaCha20-Poly1305 وتُخزّن في مخزن أسرار PRX في `~/.local/share/prx/secrets/`. يُشتق مفتاح التشفير من هوية الجهاز.

### ذو صلة

- [نظرة عامة على المصادقة](/ar/prx/auth/) -- بنية المصادقة
- [تدفق OAuth2](/ar/prx/auth/#oauth2) -- توثيق تدفق OAuth2 التفصيلي
- [ملفات تعريف المصادقة](/ar/prx/auth/#profiles) -- إدارة ملفات التعريف
- [مخزن الأسرار](/ar/prx/security/#secrets) -- كيفية تخزين الرموز بأمان

---

## prx config {#config}

قراءة وكتابة والتحقق من صحة وتحويل ملف إعدادات PRX دون تحرير TOML يدويًا.

### الاستخدام

```bash
prx config <SUBCOMMAND> [OPTIONS]
```

### الأوامر الفرعية

#### `prx config get`

قراءة قيمة إعداد بمسار مفتاح منقّط.

```bash
prx config get <KEY> [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--config` | `-c` | `~/.config/prx/config.toml` | مسار ملف الإعدادات |
| `--json` | `-j` | `false` | إخراج القيمة بتنسيق JSON |

```bash
# الحصول على المزود الافتراضي
prx config get providers.default

# الحصول على منفذ البوابة
prx config get gateway.port

# الحصول على قسم كامل بتنسيق JSON
prx config get providers --json
```

#### `prx config set`

تعيين قيمة إعداد.

```bash
prx config set <KEY> <VALUE> [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--config` | `-c` | `~/.config/prx/config.toml` | مسار ملف الإعدادات |

```bash
# تغيير المزود الافتراضي
prx config set providers.default "anthropic"

# تغيير منفذ البوابة
prx config set gateway.port 8080

# تعيين قيمة منطقية
prx config set evolution.l1.enabled true

# تعيين قيمة متداخلة
prx config set providers.anthropic.default_model "claude-sonnet-4-20250514"
```

#### `prx config schema`

طباعة مخطط JSON الكامل للإعدادات. مفيد للإكمال التلقائي في المحرر والتحقق من الصحة.

```bash
prx config schema [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--output` | `-o` | stdout | كتابة المخطط في ملف |
| `--format` | | `json` | تنسيق المخرج: `json` أو `yaml` |

```bash
# طباعة المخطط في المخرج القياسي
prx config schema

# حفظ المخطط لتكامل المحرر
prx config schema --output ~/.config/prx/schema.json
```

#### `prx config split`

تقسيم ملف إعدادات موحد إلى ملفات منفصلة لكل قسم. ينشئ مجلد إعدادات بملفات منفصلة للمزودين والقنوات والمهام الدورية وغيرها.

```bash
prx config split [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--config` | `-c` | `~/.config/prx/config.toml` | ملف الإعدادات المصدر |
| `--output-dir` | `-o` | `~/.config/prx/config.d/` | مجلد المخرج |

```bash
prx config split

# النتيجة:
# ~/.config/prx/config.d/
#   providers.toml
#   channels.toml
#   cron.toml
#   memory.toml
#   evolution.toml
#   gateway.toml
#   security.toml
```

#### `prx config merge`

دمج مجلد إعدادات مقسّم في ملف واحد.

```bash
prx config merge [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--input-dir` | `-i` | `~/.config/prx/config.d/` | المجلد المصدر |
| `--output` | `-o` | `~/.config/prx/config.toml` | ملف المخرج |
| `--force` | `-f` | `false` | الكتابة فوق ملف المخرج الحالي |

```bash
prx config merge --output /etc/prx/config.toml --force
```

### أمثلة

```bash
# فحص سريع للإعدادات
prx config get .  # طباعة الإعدادات بالكامل

# تحديث مفتاح المزود
prx config set providers.anthropic.api_key "sk-ant-..."

# توليد المخطط لـ VS Code
prx config schema --output ~/.config/prx/schema.json
# ثم في settings.json الخاص بـ VS Code:
# "json.schemas": [{"fileMatch": ["**/prx/config.toml"], "url": "./schema.json"}]

# نسخ احتياطي وتقسيم للتحكم بالإصدارات
cp ~/.config/prx/config.toml ~/.config/prx/config.toml.bak
prx config split
cd ~/.config/prx/config.d && git init && git add . && git commit -m "initial config"
```

### ذو صلة

- [نظرة عامة على الإعدادات](/ar/prx/config/) -- تنسيق وهيكل ملف الإعدادات
- [المرجع الكامل](/ar/prx/config/reference) -- جميع خيارات الإعدادات
- [إعادة التحميل الفوري](/ar/prx/config/#hot-reload) -- إعادة تحميل الإعدادات أثناء التشغيل
- [متغيرات البيئة](/ar/prx/config/#environment) -- تجاوزات متغيرات البيئة

---

## prx doctor {#doctor}

تشغيل تشخيصات شاملة على تثبيت PRX. يتحقق من صحة الإعدادات واتصال الخادم وصحة القنوات والوصول لواجهة API الخاصة بالمزودين وتوفر النماذج.

### الاستخدام

```bash
prx doctor [SUBCOMMAND] [OPTIONS]
```

### الخيارات

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--config` | `-c` | `~/.config/prx/config.toml` | مسار ملف الإعدادات |
| `--json` | `-j` | `false` | المخرج بتنسيق JSON |
| `--verbose` | `-v` | `false` | عرض مخرجات الفحص التفصيلية |
| `--fix` | | `false` | محاولة الإصلاح التلقائي للمشاكل الشائعة |

### الأوامر الفرعية

#### `prx doctor` (بدون أمر فرعي)

تشغيل جميع فحوصات التشخيص.

```bash
prx doctor
```

**مثال على المخرج:**

```
 PRX Doctor
 ══════════════════════════════════════════

 Configuration
   Config file exists ............... OK
   Config file valid ................ OK
   Data directory writable .......... OK

 Daemon
   Daemon running ................... OK (PID 12345)
   Gateway reachable ................ OK (127.0.0.1:3120)
   Uptime ........................... 3d 14h 22m

 Providers
   anthropic ....................... OK (claude-sonnet-4-20250514)
   ollama .......................... OK (llama3, 2 models)
   openai .......................... WARN (key not configured)

 Channels
   telegram-main ................... OK (connected)
   discord-dev ..................... OK (connected)
   slack-team ...................... FAIL (auth error)

 Memory
   Backend (sqlite) ................ OK
   Entries ......................... 1,247

 Evolution
   Engine .......................... OK (running)
   Last L1 cycle ................... 2h ago

 Summary: 10 passed, 1 warning, 1 failure
```

#### `prx doctor models`

التحقق من توفر النماذج عبر جميع المزودين المضبوطين.

```bash
prx doctor models [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--provider` | `-P` | الكل | فحص مزود محدد فقط |

```bash
# فحص نماذج جميع المزودين
prx doctor models

# فحص نماذج Ollama فقط
prx doctor models --provider ollama
```

**مثال على المخرج:**

```
 Provider     Model                        Status    Latency
 anthropic    claude-sonnet-4-20250514              OK        245ms
 anthropic    claude-haiku-4-20250514               OK        189ms
 ollama       llama3                       OK        12ms
 ollama       codellama                    OK        15ms
 openai       gpt-4o                       SKIP (no key)
```

### فحوصات التشخيص

يجري الفاحص الفحوصات التالية:

| الفئة | الفحص | الوصف |
|-------|-------|-------|
| الإعدادات | وجود الملف | ملف الإعدادات موجود في المسار المتوقع |
| الإعدادات | صحة البنية | يتم تحليل TOML بدون أخطاء |
| الإعدادات | صحة المخطط | جميع القيم تطابق الأنواع والنطاقات المتوقعة |
| الخادم | العملية تعمل | معرف عملية الخادم (PID) نشط |
| الخادم | البوابة قابلة للوصول | نقطة نهاية HTTP للسلامة تستجيب |
| المزودون | مفتاح API معيّن | مفاتيح API المطلوبة مضبوطة |
| المزودون | API قابلة للوصول | واجهة API الخاصة بالمزود تستجيب لطلب اختبار |
| القنوات | الرمز صالح | رموز بوتات القنوات مقبولة |
| القنوات | متصلة | القناة متصلة بشكل نشط |
| الذاكرة | الواجهة متاحة | مخزن الذاكرة قابل للوصول |
| التطور | المحرك يعمل | محرك التطور نشط |

### الإصلاح التلقائي

تحاول الراية `--fix` حل المشاكل الشائعة تلقائيًا:

- إنشاء مجلدات البيانات المفقودة
- تحديث رموز OAuth منتهية الصلاحية
- إعادة تشغيل القنوات المنقطعة
- إزالة مدخلات الذاكرة المؤقتة غير الصالحة

```bash
prx doctor --fix
```

### ذو صلة

- [prx daemon](#daemon) -- تشغيل الخادم إذا لم يكن يعمل
- [prx channel doctor](#channel) -- تشخيصات القنوات التفصيلية
- [استكشاف الأخطاء](/ar/prx/troubleshooting/) -- الأخطاء الشائعة وحلولها
- [دليل التشخيص](/ar/prx/troubleshooting/#diagnostics) -- تشخيصات متعمقة

---

## prx service {#service}

تثبيت وتشغيل وإيقاف والتحقق من حالة PRX كخدمة نظام. يدعم كلاً من systemd (معظم توزيعات Linux) وOpenRC (Alpine، Gentoo).

### الاستخدام

```bash
prx service <SUBCOMMAND> [OPTIONS]
```

### الأوامر الفرعية

#### `prx service install`

إنشاء وتثبيت ملف وحدة خدمة لنظام init الحالي.

```bash
prx service install [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--config` | `-c` | `~/.config/prx/config.toml` | مسار ملف الإعدادات للخدمة |
| `--user` | `-u` | المستخدم الحالي | المستخدم الذي تعمل الخدمة باسمه |
| `--group` | `-g` | المجموعة الحالية | المجموعة التي تعمل الخدمة باسمها |
| `--bin-path` | | يُكتشف تلقائيًا | مسار ملف `prx` التنفيذي |
| `--enable` | | `false` | تفعيل الخدمة للبدء عند الإقلاع |
| `--user-service` | | `false` | التثبيت كخدمة systemd على مستوى المستخدم (لا يتطلب sudo) |

```bash
# التثبيت كخدمة نظام (يتطلب sudo)
sudo prx service install --user prx --group prx --enable

# التثبيت كخدمة مستخدم (بدون sudo)
prx service install --user-service --enable

# التثبيت بمسار إعدادات مخصص
sudo prx service install --config /etc/prx/config.toml --user prx
```

يقوم أمر التثبيت بـ:

1. اكتشاف نظام init (systemd أو OpenRC)
2. إنشاء ملف الخدمة المناسب
3. تثبيته في الموقع الصحيح (`/etc/systemd/system/prx.service` أو `/etc/init.d/prx`)
4. تفعيل الخدمة للإقلاع اختياريًا

#### `prx service start`

تشغيل خدمة PRX.

```bash
prx service start
```

```bash
# خدمة النظام
sudo prx service start

# خدمة المستخدم
prx service start
```

#### `prx service stop`

إيقاف خدمة PRX بسلاسة.

```bash
prx service stop
```

```bash
sudo prx service stop
```

#### `prx service status`

عرض حالة الخدمة الحالية.

```bash
prx service status [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--json` | `-j` | `false` | المخرج بتنسيق JSON |

**مثال على المخرج:**

```
 PRX Service Status
 ──────────────────
 State:      running
 PID:        12345
 Uptime:     3d 14h 22m
 Memory:     42 MB
 Init:       systemd
 Unit:       prx.service
 Enabled:    yes (start on boot)
 Config:     /etc/prx/config.toml
 Log:        journalctl -u prx
```

### ملفات الوحدة المولّدة

#### systemd

يتضمن ملف وحدة systemd المولّد توجيهات تقوية أمنية للإنتاج:

```ini
[Unit]
Description=PRX AI Agent Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
ExecStart=/usr/local/bin/prx daemon --config /etc/prx/config.toml
ExecReload=/bin/kill -HUP $MAINPID
Restart=on-failure
RestartSec=5
User=prx
Group=prx
RuntimeDirectory=prx
StateDirectory=prx
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/var/lib/prx /var/log/prx

[Install]
WantedBy=multi-user.target
```

#### OpenRC

```bash
#!/sbin/openrc-run

name="PRX AI Agent Daemon"
command="/usr/local/bin/prx"
command_args="daemon --config /etc/prx/config.toml"
command_user="prx:prx"
pidfile="/run/prx.pid"
start_stop_daemon_args="--background --make-pidfile"

depend() {
    need net
    after firewall
}
```

### خدمة على مستوى المستخدم

لعمليات النشر الفردية، ثبّت كخدمة systemd على مستوى المستخدم. لا يتطلب هذا صلاحيات root:

```bash
prx service install --user-service --enable

# الإدارة باستخدام systemctl --user
systemctl --user status prx
systemctl --user restart prx
journalctl --user -u prx -f
```

### ذو صلة

- [prx daemon](#daemon) -- إعدادات الخادم والإشارات
- [prx doctor](#doctor) -- التحقق من صحة الخدمة
- [نظرة عامة على الإعدادات](/ar/prx/config/) -- مرجع ملف الإعدادات

---

## prx skills {#skills}

إدارة المهارات -- حزم قدرات معيارية توسّع ما يمكن لوكيل PRX فعله. تجمع المهارات المطالبات وإعدادات الأدوات وإضافات WASM في وحدات قابلة للتثبيت.

### الاستخدام

```bash
prx skills <SUBCOMMAND> [OPTIONS]
```

### الأوامر الفرعية

#### `prx skills list`

عرض المهارات المثبتة والمهارات المتاحة من السجل.

```bash
prx skills list [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--installed` | | `false` | عرض المهارات المثبتة فقط |
| `--available` | | `false` | عرض المهارات المتاحة (غير المثبتة) فقط |
| `--json` | `-j` | `false` | المخرج بتنسيق JSON |

**مثال على المخرج:**

```
 Name              Version   Status      Description
 code-review       1.2.0     installed   Automated code review with context
 web-research      1.0.3     installed   Deep web research with source citing
 image-gen         0.9.1     available   Image generation via DALL-E / Stable Diffusion
 data-analysis     1.1.0     available   CSV/JSON data analysis and visualization
 git-workflow      1.0.0     installed   Git branch management and PR creation
```

#### `prx skills install`

تثبيت مهارة من السجل أو من مسار محلي.

```bash
prx skills install <NAME|PATH> [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--version` | `-v` | الأحدث | إصدار محدد للتثبيت |
| `--force` | `-f` | `false` | إعادة التثبيت حتى لو كانت مثبتة بالفعل |

```bash
# التثبيت من السجل
prx skills install code-review

# تثبيت إصدار محدد
prx skills install web-research --version 1.0.2

# التثبيت من مسار محلي
prx skills install ./my-custom-skill/

# فرض إعادة التثبيت
prx skills install code-review --force
```

#### `prx skills remove`

إلغاء تثبيت مهارة.

```bash
prx skills remove <NAME> [OPTIONS]
```

| الراية | اختصار | القيمة الافتراضية | الوصف |
|--------|--------|-------------------|-------|
| `--force` | `-f` | `false` | تجاوز طلب التأكيد |

```bash
prx skills remove image-gen
prx skills remove image-gen --force
```

### هيكل المهارة

تحتوي حزمة المهارة على:

```
my-skill/
  skill.toml          # بيانات وصفية وإعدادات المهارة
  system_prompt.md    # تعليمات مطالبة النظام الإضافية
  tools.toml          # تعريفات الأدوات والصلاحيات
  plugin.wasm         # ملف إضافة WASM ثنائي اختياري
```

ملف بيان `skill.toml`:

```toml
[skill]
name = "my-skill"
version = "1.0.0"
description = "What this skill does"
author = "your-name"

[permissions]
tools = ["shell", "http_request"]
memory = true
```

### مجلد المهارات

تُخزّن المهارات المثبتة في:

```
~/.local/share/prx/skills/
  code-review/
  web-research/
  git-workflow/
```

### ذو صلة

- [نظرة عامة على الإضافات](/ar/prx/plugins/) -- نظام إضافات WASM
- [نظرة عامة على الأدوات](/ar/prx/tools/) -- الأدوات المدمجة
- [دليل المطور](/ar/prx/plugins/developer-guide) -- بناء إضافات مخصصة
