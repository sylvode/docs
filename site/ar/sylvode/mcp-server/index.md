---
title: خادم MCP
description: يوفّر خادم MCP في Sylvode 189 أداة و4 موارد ثابتة و22 قالب موارد عبر HTTP وstdio وSSE. يعمل كل طلب HTTP وSSE باسم بوت مساحة العمل الخاص بالمستدعي نفسه.
---
# خادم MCP

يتضمن Sylvode **خادم MCP (Model Context Protocol)** مدمجًا يتيح لمساعدي الذكاء الاصطناعي العمل مع المشاريع والمهام والسبرينت والوسوم والتعليقات والمقترحات والنماذج والإضافات وكائنات Flow وغيرها. يوفّر **189 أداة**؛ والعدد وتجزئة لأسماء الأدوات المرتبة مثبّتان في `apps/mcp-server/tool-registry-baseline.json` ويُتحقق منهما مقابل السجل الحي.

الخادم هو الملف التنفيذي `mcp-server` الذي يُشغَّل باستخدام `serve`. لا يحتفظ بأي اتصال بقاعدة البيانات ولا بأي مفتاح توقيع: بل يمرّر كل استدعاء إلى Sylvode API.

## بروتوكولات النقل

| بروتوكول النقل | الأمر | نقاط النهاية |
|-----------|---------|-----------|
| **HTTP** | `mcp-server serve --transport http` | `POST /mcp/rpc`، `GET /sse`، `POST /messages`، `GET /health` |
| **stdio** | `mcp-server serve --transport stdio` | JSON-RPC على stdin/stdout |
| **SSE** | `mcp-server serve --transport sse` | `GET /sse`، `POST /messages`، `GET /health` -- دون `/mcp/rpc` |

يأتي بروتوكول النقل وعنوان الاستماع من `mcp.transport` (الافتراضي `stdio`) و`mcp.bind_addr` (الافتراضي `127.0.0.1:8090`) في ملف الإعدادات، أو من `--transport` و`--bind-addr` اللذين يتجاوزان الملف. بروتوكول النقل HTTP وحده يقدّم جميع نقاط النهاية على منفذ واحد. يشغّل مكدس compose المرفق `serve --transport http --bind-addr 0.0.0.0:8090` وينشر المنفذ `8090`.

## المصادقة {#authentication}

**يُنفَّذ طلب HTTP أو SSE باسم مستدعيه نفسه.** تتطلب `/mcp/rpc` و`/sse` و`/messages` الترويسة `Authorization: Bearer <opr_ bot token>` وتردّ بـ `401` على أي شيء آخر؛ ولا تبقى مفتوحة إلا `/health`، حتى تستمر فحوص السلامة في العمل. يمرّر الخادم الرمز الذي قدّمه الطلب إلى الـ API دون تغيير، ويصادقه الـ API، بحيث يُجري كل استدعاءٍ بوتٌ مسمّى ويسجّل مسار التدقيق ذلك البوت. لا يوجد سر وارد مشترك ولا أي إعداد يخفف هذا الشرط.

لا تملك بروتوكول النقل stdio وأداة CLI ترويسة لكل طلب، لذا يعملان باسم `mcp.bot_token` من ملف الإعدادات.

ينتمي رمز البوت إلى مساحة عمل واحدة، ويحمل البادئة `opr_`، ويحمل أذونات: `read` (طرق HTTP الآمنة)، و`write` (يضيف الطرق غير الآمنة)، و`admin` (يُحتسب أيضًا مديرًا لمساحة العمل). كما يرتبط بسطح نقل واحد، ويرفضه الـ API على أي سطح آخر: استخدم `mcp_stdio` لعميل stdio، و`mcp_http` أو `mcp_sse` لعميل خادم HTTP أو SSE مشترك. تستخدم الرموز المُنشأة في واجهة الويب السطح `rest`، لذا أنشئ رموز MCP عبر `POST /api/v1/workspaces/{workspace_id}/bots` مع `transport_surface`؛ راجع [رموز البوت](/ar/sylvode/workspace/#bot-tokens). لا يُعرض الرمز الخام إلا مرة واحدة عند إنشائه.

## الإعدادات

يقرأ الخادم القسم `[mcp]` من ملف إعدادات Sylvode ولا يقرأ أي متغيرات بيئة:

```toml
[mcp]
api_url = "http://localhost:8081"     # default; use http://api:8080 inside the compose network
bot_token = "opr_your_token_here"     # required for stdio; unused by http and sse
workspace_id = "your-workspace-uuid"  # required
transport = "stdio"                   # stdio | http | sse
bind_addr = "127.0.0.1:8090"          # http and sse only
```

راجع [مرجع الإعدادات](/ar/sylvode/configuration/) للملف كاملًا. تتجاوز `--api-url` و`--bot-token` و`--workspace-id` و`--transport` و`--bind-addr` الملف؛ احتفظ بالرمز في الملف، لأن القيمة الموجودة في `argv` يمكن للعمليات المحلية الأخرى قراءتها.

### Claude Desktop / Cursor / Codex (stdio)

```json
{
  "mcpServers": {
    "sylvode": {
      "command": "/path/to/mcp-server",
      "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
    }
  }
}
```

لا توجد كتلة `env`. استخدم مسارًا مطلقًا لـ `--config`: فالمسار الافتراضي `config/sylvode.toml` نسبي إلى أي دليل عمل يشغّل عميل MCP العملية فيه.

### عملاء HTTP

يخدم خادم مشترك واحد مستدعين كثيرين، ويرسل كل عميل رمز البوت **الخاص به**:

```json
{
  "mcpServers": {
    "sylvode": {
      "type": "http",
      "url": "http://localhost:8090/mcp/rpc",
      "headers": { "Authorization": "Bearer opr_your_own_workspace_bot_token" }
    }
  }
}
```

### وضع HTTP

```bash
# Start the MCP server
./target/release/mcp-server serve --config config/sylvode.toml --transport http --bind-addr 127.0.0.1:8090

# Health check (no token needed)
curl http://localhost:8090/health

# List the tools
curl -X POST http://localhost:8090/mcp/rpc \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

يؤدي تمرير `params.project_id` إلى `tools/list` إلى إعادة مجموعة الأدوات مُرشَّحة وفق قدرات ذلك المشروع.

### وضع SSE

```bash
# 1. Open the stream; the first event names the session endpoint
curl -N -H "Accept: text/event-stream" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  http://localhost:8090/sse
# -> event: endpoint
# -> data: /messages?session_id=<uuid>

# 2. POST a request to that endpoint
curl -X POST "http://localhost:8090/messages?session_id=<uuid>" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"projects.list","arguments":{}}}'
# -> the response arrives on the stream as event: message
```

### Docker Compose

يعرّف ملف `docker-compose.yml` المرفق الخدمة على النحو التالي:

```yaml
mcp-server:
  build:
    context: .
    dockerfile: Dockerfile.prebuilt
    args:
      APP_BIN: mcp-server
  command:
    - "/app/mcp-server"
    - "serve"
    - "--config"
    - "/app/config/sylvode.toml"
    - "--transport"
    - "http"
    - "--bind-addr"
    - "0.0.0.0:8090"
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_MCP_PORT:-8090}:8090"
  volumes:
    - ${SYLVODE_MCP_CONFIG_PATH:-./config/sylvode.compose.mcp.toml}:/app/config/sylvode.toml:ro
```

لا يحمل ملف إعداداتها إلا `[logging]` و`[mcp]`، دون عنوان URL لقاعدة بيانات ودون مفتاح توقيع.

## الأدوات (189)

أعداد الأدوات في السجل حسب المجال:

| المجال | العدد | أمثلة على الأدوات |
|--------|------:|---------------|
| Flow: الكائنات والمجموعات (Collections) والسجلات والتعاون والتسليمات وعلامة الميزة | 38 | `objects.create`، `objects.reference`، `collections.query`، `records.create`، `collab.status`، `flow.feature_get` |
| النماذج الشاملة (النماذج والسجلات والعروض والأذونات وإصدارات المخطط والمرفقات) | 33 | `forms.create`، `forms.update_schema`، `form_records.create`، `form_attachments.list` |
| عناصر العمل | 11 | `work_items.create`، `work_items.get_by_identifier`، `work_items.search` |
| أدوات السيناريوهات | 9 | `code.change_proposal.create`، `documents.review_risk`، `approval.request` |
| المشاريع | 5 | `projects.list`، `projects.create` |
| الوسوم | 5 | `labels.create`، `labels.list_by_project` |
| الإضافات | 5 | `plugins.install`، `plugins.invoke`، `plugin_invocations.list` |
| المقترحات ونتائج الفحص | 5 | `proposals.create`، `check_results.create` |
| أنواع المشاريع والموارد | 6 | `project_types.get`، `project_resources.create` |
| استيراد الصفحات القديمة | 4 | `legacy_pages.inventory`، `legacy_pages.import_preview` |
| السبرينت | 4 | `sprints.create`، `sprints.update` |
| التعليقات | 3 | `comments.create`، `comments.list`، `comments.delete` |
| السياق | 3 | `context.get_project`، `context.get_agent_policy` |
| قوالب السيناريوهات | 3 | `scenario_templates.list`، `scenario_templates.install` |
| أدوات منفردة | 6 | `events.tail`، `files.upload`، `members.list`، `search.all`، `release.readiness.get`، `bot_operation_logs.list` |

تُولَّد القائمة الكاملة مع مخططات المعاملات الدقيقة من الشيفرة؛ لا تعتمد على نسخة منقولة يدويًا. احصل عليها بالملف التنفيذي `list-tools` (دون الحاجة إلى API قيد التشغيل) أو باستدعاء `tools/list`:

```bash
cargo run --bin list-tools
```

### الأدوات الشائعة الاستخدام

| الأداة | المعاملات المطلوبة | الوصف |
|------|---------------------|-------------|
| `projects.list` | -- | سرد مشاريع مساحة عمل البوت |
| `projects.create` | `key`، `name` | إنشاء مشروع؛ لا يجوز أن يحتوي المفتاح إلا على أحرف إنجليزية كبيرة وأرقام |
| `work_items.list` | `project_id` | سرد عناصر العمل مع مرشحات اختيارية، مقسّمة إلى صفحات |
| `work_items.get` | `work_item_id` | جلب عنصر عمل |
| `work_items.get_by_identifier` | `identifier` | جلب عنصر عمل بالمعرّف، مثل `API-42` |
| `work_items.create` | `project_id`، `title` | إنشاء عنصر عمل؛ واختياريًا `state` و`priority` و`description` و`assignee_id` و`sprint_id` و`due_at` و`attachments` |
| `work_items.update` | `work_item_id` | تحديث عنصر عمل |
| `work_items.search` | `query` | البحث في عناصر العمل عبر المشاريع التي يستطيع المستدعي الوصول إليها |
| `comments.create` | `work_item_id`، `content` | إنشاء تعليق؛ وتُحَل إشارات `@mentions` في المحتوى |
| `labels.create` | `name` | إنشاء وسم لمساحة العمل؛ `color` اختياري |
| `sprints.create` | `project_id`، `name` | إنشاء سبرينت |
| `proposals.create` | `title`، `content`، `project_id` | إنشاء مقترح حوكمة في حالة المسودة |
| `files.upload` | `filename`، `content_base64` | رفع ملف (بحد أقصى 50 MB) وإعادة عنوان URL الخاص به |
| `members.list` | -- | سرد أعضاء مساحة العمل وأدوارهم |
| `search.all` | `query` | البحث في المشاريع وعناصر العمل والتعليقات |

لا تضيف الإضافات إدخالات إلى `tools/list`؛ يُوصل إلى منطق الإضافات عبر `plugins.invoke`.

## الموارد

يُعيد `resources/list` أربعة موارد ثابتة:

- `sylvode://skills/openpr-mcp`
- `sylvode://guides/agents`
- `sylvode://guides/workflows`
- `sylvode://scenario-templates`

يُعيد `resources/templates/list` 22 قالب موارد، بما في ذلك موارد المشاريع والنماذج والسجلات وقوالب السيناريوهات والمهام، وموارد Flow `sylvode://objects/{object_id}` وسجلّه التاريخي ومخططه، وسجلات المجموعات (Collections)، ومتصفح مساحة العمل.

يقبل `resources/read` أيضًا الصيغة القديمة `openpr://` لكل معرّف URI. ويُعيد المحتوى نفسه مع تعيين `_meta.canonical_uri` إلى معرّف `sylvode://`، ومع `_meta.deprecation = {"replaced_by": "<sylvode:// URI>", "earliest_removal": "2.0"}` في حالة القراءة عبر `openpr://`. لا تُعيد نقاط نهاية السرد إلا معرّفات `sylvode://`.

## ترويسات الإسناد

عندما يستدعي خادم MCP أو أداة CLI الـ API، يرسلان `X-Sylvode-MCP-Tool` و`X-Sylvode-MCP-Surface`، بالإضافة إلى `X-OpenPR-MCP-Tool` و`X-OpenPR-MCP-Surface` القديمتين بالقيم نفسها. يقبل الـ API أيًّا من المجموعتين؛ وإذا اختلفت قيم حقل واحد، يُرفض الطلب برمز الغلاف `401`.

## التكامل مع الوكلاء

لوكلاء البرمجة، يوفّر المستودع:

- **AGENTS.md** (`apps/mcp-server/AGENTS.md`) -- أنماط سير العمل وأمثلة على الأدوات.
- **حزمة المهارة** (`skills/openpr-mcp/SKILL.md`) -- مهارة محكومة مع قوالب سير عمل، تُقدَّم أيضًا كمورد `sylvode://skills/openpr-mcp`.

سير العمل الموصى به:

1. اقرأ `AGENTS.md` أو مورد المهارة لفهم دلالات الأدوات.
2. استدعِ `tools/list` وقت التشغيل للحصول على الأدوات والمخططات الحالية.
3. اتبع أنماط سير العمل: البحث، الإنشاء، الوسم، التعليق.

## الخطوات التالية

- [CLI](/ar/sylvode/cli/) -- أوامر مساحة العمل في `sylvode` و`tools call`
- [نظرة عامة على الـ API](/ar/sylvode/api/) -- REST API
- [الأعضاء والأذونات](/ar/sylvode/workspace/#members) -- رموز البوت
- [الإعدادات](/ar/sylvode/configuration/) -- القسم `[mcp]`
