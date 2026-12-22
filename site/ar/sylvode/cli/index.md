---
title: مرجع CLI
description: أداة سطر الأوامر sylvode -- أوامر Flow وأوامر مساحة العمل، والخيارات العامة، والإعدادات، وصيغ المخرجات، ورموز الخروج -- وأسماء CLI القديمة الخاصة بـ mcp-server.
---
# مرجع CLI

`sylvode` هي أداة سطر الأوامر الخاصة بـ Sylvode. تضم عائلتين من الأوامر:

- **أوامر Flow** -- `features` و`objects` و`collections` و`records` و`collab` و`deliveries` -- لكائنات Flow والمجموعات (Collections) والسجلات وتشخيصات التعاون.
- **أوامر مساحة العمل** -- `projects` و`work-items` و`comments` و`labels` و`sprints` و`search` و`files` و`operation-logs` و`tools` -- للمشاريع والمهام وبقية مساحة العمل.

يتصل كل أمر بـ API قيد التشغيل لـ Sylvode؛ ولا تحتفظ أداة CLI بأي حالة محلية. لا يحتوي `sylvode` على أمر `serve`: يُشغَّل خادم MCP باستخدام `mcp-server serve` (راجع [خادم MCP](/ar/sylvode/mcp-server/)).

## التثبيت

`sylvode` ملف تنفيذي ضمن الحزمة `mcp-server` في مستودع Sylvode:

```bash
cargo build --release -p mcp-server --bin sylvode
# -> target/release/sylvode
```

يبنيه `cargo build --workspace --release` مع الملفات التنفيذية الأخرى.

## الإعدادات

يقرأ `sylvode` القسم `[mcp]` من ملف إعدادات Sylvode ولا يقرأ أي متغيرات بيئة:

```toml
[mcp]
api_url = "http://localhost:8081"        # default: http://localhost:8081
bot_token = "opr_your_token_here"        # required: the CLI always acts as this bot
workspace_id = "your-workspace-uuid"     # required
```

الملف هو `config/sylvode.toml` نسبةً إلى دليل العمل، ما لم يحدد `--config` ملفًا آخر. يُستخدم الملف القديم `config/openpr.toml` عند غياب الملف الجديد، مع تحذير إهمال على stderr؛ وإذا وُجد الاثنان، يفشل الأمر حتى يختار `--config` أحدهما.

تقدّم أداة CLI رمزها عبر بروتوكول النقل `cli`، ولا يعمل رمز البوت إلا على سطح النقل الذي أُنشئ له. أنشئ الرمز عبر `POST /api/v1/workspaces/{workspace_id}/bots` مع `"transport_surface": "cli"`؛ راجع [رموز البوت](/ar/sylvode/workspace/#bot-tokens).

## الخيارات العامة

| الخيار | الوصف | الافتراضي |
|--------|-------------|---------|
| `--config <PATH>` | ملف الإعدادات | `config/sylvode.toml` (مع الرجوع إلى `config/openpr.toml` القديم) |
| `--format <FORMAT>` | `json` (العقد الآلي المستقر) أو `table` (عرض للبشر) | `json` |
| `--api-url <API_URL>` | يتجاوز `mcp.api_url` | -- |
| `--bot-token <BOT_TOKEN>` | يتجاوز `mcp.bot_token` | -- |

تقبل أوامر مساحة العمل أيضًا `--workspace-id <WORKSPACE_ID>`، الذي يتجاوز `mcp.workspace_id`. فضّل ملف الإعدادات للرمز: فالقيمة الممرَّرة في `argv` يمكن للعمليات المحلية الأخرى قراءتها.

شغّل `sylvode <COMMAND> --help` لمعرفة خيارات أمر ما. لا يحتوي `sylvode` على خيار `--version`.

## المخرجات ورموز الخروج

تحتفظ العائلتان باصطلاحات مخرجات مختلفة:

| | أوامر Flow | أوامر مساحة العمل |
|---|---|---|
| مخرجات `--format json` | غلاف `sylvode.cli.v1` مضغوط يتضمن `schema_version` و`ok` و`command` و`data` أو `error` و`request_id` | نص الأداة كما يُعاد عبر طبقة أدوات MCP (غلاف الـ API منسّقًا للقراءة)، دون غلاف `sylvode.cli.v1` |
| الفشل | غلاف فشل على stdout | رسالة على stderr، وstdout فارغ |
| رموز الخروج | الجدول الكامل أدناه | `0` نجاح، `1` فشل، `2` وسائط غير صالحة |
| اختيار مساحة العمل | `--workspace <ID>` لكل أمر حيثما يحتاج الأمر إليه | `--workspace-id` العام، وافتراضيًا `mcp.workspace_id` |
| مسار الطلب | REST API مباشرة | عبر طبقة أدوات MCP، بما في ذلك فحوص سياسة المشروع وتدقيق الأدوات |

يبدو نجاح أمر Flow وفشله كما يلي:

```json
{"schema_version":"sylvode.cli.v1","ok":true,"command":"objects.get","data":{},"request_id":"uuid"}
{"schema_version":"sylvode.cli.v1","ok":false,"command":"objects.get","error":{"code":"not_found","message":"...","recoverable":false,"details":{}},"request_id":"uuid"}
```

رموز خروج أوامر Flow:

| الرمز | المعنى |
|-----:|---------|
| 0 | نجاح |
| 2 | وسائط محلية أو JSON أو ملف غير صالح؛ لم يُرسَل أي طلب |
| 3 | غير مصادَق |
| 4 | محظور، أو الميزة أو السياسة معطّلة |
| 5 | غير موجود |
| 6 | حالة قديمة أو متعارضة؛ أعد القراءة ثم أعد المحاولة |
| 7 | بروتوكول أو حمولة بعيدة غير صالحة |
| 8 | حد الحصة أو المعدل أو الحجم أو التعقيد |
| 9 | فشل مؤقت (تصريف، شبكة، تنافس)؛ إعادة المحاولة آمنة |
| 10 | نُفّذ أمر تحقق أو سلامة ووجد عدم اتساق |
| 11 | رفض دائم من جهة الخادم؛ إعادة المحاولة لا تفيد |

## أوامر مساحة العمل

| الأمر | الصيغة |
|---------|----------|
| `projects list` | سرد جميع المشاريع في مساحة العمل |
| `projects get <ID>` | جلب مشروع بمعرّف UUID |
| `projects create --key <KEY> --name <NAME> [--description <TEXT>]` | إنشاء مشروع. لا يجوز أن يحتوي المفتاح إلا على أحرف إنجليزية كبيرة وأرقام |
| `work-items list --project <PROJECT> [--state <STATE>]` | سرد عناصر العمل في مشروع |
| `work-items get <ID>` | جلب عنصر عمل بمعرّف UUID أو بالمعرّف (مثل `PRX-42`) |
| `work-items create --project <PROJECT> --title <TITLE> [--state <STATE>] [--priority <PRIORITY>] [--description <TEXT>]` | إنشاء عنصر عمل. القيمة الافتراضية لـ `--state` هي `backlog`، ولـ `--priority` هي `medium` |
| `work-items search --query <QUERY>` | البحث في عناصر العمل |
| `work-items update <ID> [--state <STATE>] [--priority <PRIORITY>] [--title <TITLE>]` | تحديث عنصر عمل |
| `comments list --work-item <WORK_ITEM>` | سرد التعليقات على عنصر عمل |
| `comments create --work-item <WORK_ITEM> --content <CONTENT>` | إنشاء تعليق |
| `labels list [--project <PROJECT>]` | سرد وسوم مساحة العمل، أو وسوم مشروع واحد |
| `sprints list --project <PROJECT>` | سرد سبرينتات مشروع |
| `search <QUERY>` | بحث شامل في مساحة العمل |
| `files upload --file <FILE>` | رفع ملف من القرص |
| `operation-logs list [--bot-id <ID>] [--tool-name <NAME>] [--outcome <OUTCOME>] [--cursor <CURSOR>] [--limit <N>]` | سرد سجلات عمليات البوت (البيانات الوصفية فقط)، الأحدث أولًا (القيمة الافتراضية لـ `--limit` هي 50) |
| `tools call --name <NAME> [--args-json <JSON>]` | استدعاء أي أداة MCP بالاسم مع كائن JSON من الوسائط (الافتراضي `{}`) |

يصل `tools call` إلى كل أداة MCP، لذا يغطي كل ما ليس له أمر فرعي مخصص. يمر عبر التحقق من المخطط والسياسة والتدقيق نفسها التي يمر بها أي استدعاء أداة آخر.

```bash
sylvode projects list --format table
sylvode projects create --key API --name "Backend API"
sylvode work-items create --project <project-uuid> --title "Fix login" --priority high
sylvode work-items get API-42
sylvode comments create --work-item <work-item-uuid> --content "Fixed in commit abc123"
sylvode files upload --file ./report.pdf
sylvode operation-logs list --outcome error --limit 50
sylvode tools call --name forms.list --args-json '{"project_id":"<project-uuid>"}'
```

## أوامر Flow

تأخذ الأوامر التي تغيّر الحالة الخيار الإلزامي `--idempotency-key`؛ وتكرار أمر بالمفتاح نفسه يعيد تشغيل النتيجة الأصلية بدلًا من تطبيقه مرتين.

| الأمر | الصيغة |
|---------|----------|
| `features flow get` | `--workspace <ID>`؛ يقرأ `flow_enabled` و`default_member_level` و`authz_epoch` |
| `features flow set` | `--workspace <ID> [--enabled <BOOL>] [--default-member-level <LEVEL>] --idempotency-key <K>`؛ لمدير مساحة العمل فقط |
| `objects create` | `--workspace <ID> [--project <ID>] --type <TYPE> --title <TITLE> [--parent <ID>] [--embed-page <ID>] [--schema-file <FILE>] --idempotency-key <K>`؛ ينشئ صفحة أو متصفحًا أو مجموعة (Collection) |
| `objects get <ID>` | `[--at-seq <N>] [--render semantic-json\|markdown]` |
| `objects query` | `--workspace <ID> [--project <ID>] [--unprojected] [--type <TYPE>] [--query <Q>] [--cursor <C>] [--limit <N>]` |
| `objects history <ID>` | `[--before-seq <N>] [--limit <N>]` |
| `objects patch <ID>` | `--patch-file <FILE> [--expected-frontier <F>] --idempotency-key <K>` |
| `objects move <ID>` | `--parent <ID> [--after <ID>] [--expected-target-frontier <F>] [--confirm-self-lockout] --idempotency-key <K>` |
| `objects grants get <ID>` / `objects grants set <ID>` | `set`: `--grant <KIND:ID=LEVEL>...` `[--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects inheritance set <ID>` | `--inherit <BOOL> [--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects link <SOURCE> <TARGET>` / `objects unlink <SOURCE>` | `link`: `--kind <TYPE>`؛ `unlink`: `--relation <ID>`؛ وكلاهما `--idempotency-key <K>` |
| `objects reference <SOURCE>` / `objects unreference <SOURCE>` | `reference`: `--target-type <TYPE> --target <ID> [--display-file <FILE>]`؛ `unreference`: `--reference <ID>`؛ وكلاهما `--idempotency-key <K>` |
| `objects convert-preview <SOURCE>` | `--frontier <F> --to <TYPE> --mapping <FILE> --idempotency-key <K>` |
| `objects convert-commit` | `--preview <ID> --frontier <F> --schema-version <N> [--confirm] --idempotency-key <K>` |
| `objects convert-status <JOB>` / `objects convert-retry <JOB>` | `convert-retry`: `[--confirm] --idempotency-key <K>` |
| `objects diff <ID>` | `--from <SEQ> --to <SEQ> [--render semantic-json\|markdown]` |
| `objects relations <ID>` | `[--direction outgoing\|incoming\|both] [--kind <TYPE>] [--cursor <C>] [--limit <N>]` |
| `objects search` | `--workspace <ID> [--project <ID>] [--unprojected] --query <Q> [--type <TYPE>] [--freshness allow-stale\|require-current] [--cursor <C>] [--limit <N>]` |
| `objects export <ID>` | `--render <RENDER> [--at-seq <N>] [--wait] --idempotency-key <K>` |
| `collections describe <ID>` / `collections query <ID>` | `query`: `--query-file <FILE> [--cursor <C>]` |
| `records create` / `records patch <ID>` | `create`: `--collection <ID>`؛ وكلاهما `--values-file <FILE> [--body <BODY>] --idempotency-key <K>` |
| `collab status` | `--workspace <ID>`؛ ملخصات سلامة مساحة العمل والتأخر والتكامل |
| `collab inspect <ID>` | البيانات الوصفية للمستند لكائن واحد؛ دون البايتات الخام أبدًا |
| `collab verify <ID>` | `[--deep] [--expected-head <N>]` |
| `collab projection-lag` | `--workspace <ID> [--project <ID>] [--cursor <C>] [--limit <N>]` |
| `collab compact <ID>` / `collab rebuild-projection <ID>` | `--dry-run` أو `--execute`، `--expected-head <N> [--confirm <ID>] --idempotency-key <K>` |
| `collab export <ID>` | `--idempotency-key <K>`؛ حزمة تحمل السجل التاريخي لكائن واحد |
| `collab export-workspace` | `--workspace <ID> [--include-history] --idempotency-key <K>` |
| `collab import-preview` | `--workspace <ID> --package <FILE> --mapping <FILE> --idempotency-key <K>` |
| `collab import-commit` | `--workspace <ID> --import <ID> --package-hash <H> --mapping-hash <H> --conflict-policy <P> [--confirm] --idempotency-key <K>` |
| `collab import-status` | `--workspace <ID> --import <ID> [--wait]` |
| `deliveries replay` | `--workspace <ID> --mode <MODE> --from <TIME> --to <TIME> [--event-type <E>] [--subscriber <S>] --dry-run\|--execute [--confirm] --idempotency-key <K>` |

مخرجات `--help` لكل أمر هي القائمة المرجعية الموثوقة لوسائطه.

## أداة CLI القديمة `mcp-server`

لا يزال الملف التنفيذي `mcp-server` يقبل أوامر مساحة العمل التسعة -- بتعريفات الأوامر والمعالجات نفسها التي في `sylvode`، مع مخرجات قياسية ورموز خروج متطابقة بايتًا ببايت -- ويطبع سطر إهمال واحدًا على stderr لكل عملية:

```
warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)
```

لا يُصدر `mcp-server serve` أي تحذير. أوامر Flow موجودة فقط تحت `sylvode`. لن تُزال أسماء CLI القديمة قبل Sylvode v2.0؛ راجع [الترحيل من OpenPR](/ar/sylvode/getting-started/installation#migrating-from-openpr).

## مثال على كتابة السكربتات

```bash
# Machine-readable output for jq
sylvode work-items list --project <project-uuid> --state in_progress --format json

# A Flow command reports failures in its envelope and exit code
sylvode objects get <object-uuid>
echo "exit code: $?"
```

## انظر أيضًا

- [خادم MCP](/ar/sylvode/mcp-server/) -- أدوات MCP التي تستدعيها أوامر مساحة العمل
- [الإعدادات](/ar/sylvode/configuration/) -- القسم `[mcp]`
- [مرجع الـ API](/ar/sylvode/api/) -- REST API
