---
title: წეს-ძრავის მიმოხილვა
description: "WAF-ის წეს-ძრავის მუშაობა. YAML-ზე დაფუძნებული დეკლარაციული წესები, მრავალი წეს-წყარო, paranoia დონეები, hot-reload და 16-ფაზიანი გამოვლენის პაიფლაინი."
---
# წეს-ძრავა

WAF ვებ-შეტევების გამოვლენისა და ბლოკვისთვის დეკლარაციულ, YAML-ზე დაფუძნებულ წეს-ძრავას იყენებს. წესები აღწერს რა შეამოწმოს, როგორ შეუსაბამოს და რა ქმედება განახორციელოს. ძრავა ყოველ შემოსულ მოთხოვნას 16 თანმიმდევრული გამოვლენის ფაზაში ყველა ჩართულ წესთან ასაბამოებს.

## წესების მუშაობა

ყოველი წესი ოთხი ძირითადი კომპონენტისგან შედგება:

1. **ველი** -- მოთხოვნის რომელი ნაწილი შეამოწმოს (path, query, body, headers და სხვ.)
2. **ოპერატორი** -- როგორ შეუსაბამოს მნიშვნელობა (regex, contains, detect_sqli და სხვ.)
3. **მნიშვნელობა** -- შესაბამობის შაბლონი ან ბარიერი
4. **ქმედება** -- რა გააკეთოს წესის შემჯამებისას (block, log, allow)

```yaml
- id: "CUSTOM-001"
  name: "Block admin path from external IPs"
  category: "access-control"
  severity: "high"
  field: "path"
  operator: "regex"
  value: "(?i)^/admin"
  action: "block"
```

## წეს-წყაროები

WAF 398 წესთან ოთხ კატეგორიაში გამოდის:

| წყარო | ფაილები | წესები | აღწერა |
|--------|-------|-------|-------------|
| OWASP CRS | 21 | 310 | OWASP ModSecurity Core Rule Set v4 (YAML-ად გადაყვანილი) |
| ModSecurity | 4 | 46 | IP რეპუტაციის, DoS-ისა და მონაცემ-გაჟონვის საზოგადოებრივი წესები |
| CVE პაჩები | 7 | 39 | Log4Shell, Spring4Shell, MOVEit და სხვ. სამიზნე ვირტუალური პაჩები |
| მომხმარებლის | 1 | 3 | პროგრამ-სპეციფიკური წესების მაგალით-შაბლონები |

გარდა ამისა, WAF ბინარაში კომპილირებულ 10+ ჩაშენებულ გამოვლენის შემოწმებს შეიცავს:

- SQL injection (libinjection + regex)
- Cross-site scripting (libinjection + regex)
- დისტანციური კოდ-შესრულება / ბრძანებ-ინექცია
- ლოკალური/დისტანციური ფაილ-ჩართვა
- Server-side request forgery (SSRF)
- Path/directory traversal
- სკანერ-გამოვლენა (Nmap, Nikto და სხვ.)
- ბოტ-გამოვლენა (მავნე ბოტები, AI-ის crawlers, headless ბრაუზერები)
- პროტოკოლ-დარღვევის გამოვლენა
- სენსიტიური სიტყვ-გამოვლენა (Aho-Corasick მრავალ-შაბლონ-შემჯამება)

## წეს-ფორმატები

WAF სამ წეს-ფაილ-ფორმატს მხარს უჭერს:

| ფორმატი | გაფართოება | აღწერა |
|--------|-----------|-------------|
| YAML | `.yaml`, `.yml` | WAF-ის native ფორმატი (რეკომენდებული) |
| ModSecurity | `.conf` | SecRule დირექტივები (ბაზისური ქვეჯგუფი: ARGS, REQUEST_HEADERS, REQUEST_URI, REQUEST_BODY) |
| JSON | `.json` | წეს-ობიექტების JSON მასივი |

სრული სქემ-ცნობარისთვის [YAML სინტაქსს](#yaml-syntax) ნახე.

## Paranoia დონეები

ყოველი წესი paranoia დონეს (1-4) აცხადებს, რომელიც შემჯამებლობის სიმკაცრეს აკონტროლებს. მაღალი დონეები მეტ შეტევას ამოიცნობს, მაგრამ მცდარ-დადებითების რისკს ზრდის.

| დონე | სახელი | აღწერა | მცდარ-დადებითების რისკი |
|-------|------|-------------|---------------------|
| 1 | ნაგულისხმევი | მაღალ-ნდობიანი წესები, წარმოება-უსაფრთხო | ძალიან დაბალი |
| 2 | რეკომენდებული | ფართო გადაფარვა, მცირე მცდ.დად. რისკი | დაბალი |
| 3 | აგრესიული | ვრცელი ევრისტიკა, დაზუსტება საჭიროა | ზომიერი |
| 4 | მაქსიმალური | ყველაფერი, სპეკულაციური შაბლონების ჩათვლით | მაღალი |

::: tip
წარმოებაში paranoia დონე 1-ით დაიწყე. ჟურნალები მიადევნე, გამონაკლისები მოარგე, შემდეგ ეტაპობრივად მაღალ დონეები ჩართე.
:::

## Hot-Reload

WAF `rules/` დირექტორიას ფაილ-ცვლილებებზე აკვირდება და ფაილის შექმნისას, შეცვლისას ან წაშლისას წესებს ავტომატურად ხელახლა ტვირთავს. ცვლილებები კონფიგურირებულ debounce ფანჯარაში (ნაგულისხმევი: 500ms) ძალაში შედის.

ხელახლა-ჩატვირთვის ხელით გამოძახებაც შეიძლება:

```bash
# Via CLI
prx-waf rules reload

# Via SIGHUP (Unix only)
kill -HUP $(pgrep waf)
```

წეს-ხელახლა-ჩატვირთვა ატომარულია -- ძველი წეს-ნაკრები ახლის სრულ კომპილაციამდე და მზაობამდე ტრაფიკს ემსახურება.

## დირექტორიის სტრუქტურა

```
rules/
├── owasp-crs/          # OWASP CRS v4 (21 files, 310 rules)
│   ├── sqli.yaml       # SQL injection (CRS 942xxx)
│   ├── xss.yaml        # Cross-site scripting (CRS 941xxx)
│   ├── rce.yaml        # Remote code execution (CRS 932xxx)
│   └── ...
├── modsecurity/        # ModSecurity community rules
├── cve-patches/        # CVE virtual patches (Log4Shell, Spring4Shell, etc.)
├── custom/             # Your application-specific rules
└── tools/              # Rule validation and sync utilities
```

## შემდეგი ნაბიჯები

- [YAML სინტაქსი](#yaml-syntax) -- წეს-სქემის სრული ცნობარი
- [ჩაშენებული წესები](#builtin-rules) -- OWASP CRS-ისა და CVE პაჩების დეტალური გადაფარვა
- [მომხმარებლის წესები](#custom-rules) -- საკუთარი გამოვლენის წესების დაწერა

---

## YAML წეს-სინტაქსი {#yaml-syntax}

ეს გვერდი WAF-ის მიერ გამოყენებულ YAML წეს-სქემას სრულად დოკუმენტირებს. ყოველი წეს-ფაილი ამ სტრუქტურას მიჰყვება.

### ფაილის სტრუქტურა

ყოველ YAML წეს-ფაილს აქვს ზედა-დონის მეტადატ-სექცია, შემდეგ წესების სია:

```yaml
version: "1.0"                     # Schema version (required)
description: "Short description"   # Human-readable label (required)
source: "OWASP CRS v4.25.0"       # Origin of the rules (optional)
license: "Apache-2.0"             # SPDX license identifier (optional)

rules:
  - <rule>
  - <rule>
```

### წეს-სქემა

`rules` სიაში ყოველ წეს-ს შემდეგი ველები აქვს:

```yaml
- id: "CRS-942100"              # Unique string ID (REQUIRED)
  name: "SQL injection attack"  # Short description (REQUIRED)
  category: "sqli"              # Category tag (REQUIRED)
  severity: "critical"          # Severity level (REQUIRED)
  paranoia: 1                   # Paranoia level 1-4 (optional, default: 1)
  field: "all"                  # Request field to inspect (REQUIRED)
  operator: "regex"             # Match operator (REQUIRED)
  value: "(?i)select.+from"     # Pattern or threshold (REQUIRED)
  action: "block"               # Action on match (REQUIRED)
  tags:                         # String tags (optional)
    - "owasp-crs"
    - "sqli"
  crs_id: 942100                # Original CRS numeric ID (optional)
  reference: "https://..."      # CVE or documentation link (optional)
```

#### სავალდებულო ველები

| ველი | ტიპი | აღწერა |
|-------|------|-------------|
| `id` | `string` | უნიკალური იდენტიფიკატორი ყველა წეს-ფაილში. ფორმატი: `<PREFIX>-<CATEGORY>-<NNN>` |
| `name` | `string` | მოკლე ადამიანისთვის-წასაკითხი აღწერა (მაქს. ~120 სიმბოლო) |
| `category` | `string` | კატეგორია-ტეგი ფილტრაციისა და ანგარიშებისთვის |
| `severity` | `string` | ერთ-ერთი: `critical`, `high`, `medium`, `low`, `info`, `notice`, `warning`, `error`, `unknown` |
| `field` | `string` | მოთხოვნის რომელი ნაწილი შეამოწმოს (ველის ცნობარი იხ.) |
| `operator` | `string` | მნიშვნელობის შემჯამების გზა (ოპერატორის ცნობარი იხ.) |
| `value` | `string` | შაბლონი, ბარიერი ან სიტყვ-სიის ფაილ-სახელი |
| `action` | `string` | წეს-შემჯამებისას ქმედება (ქმედებ-ცნობარი იხ.) |

#### სურვილისამებრ ველები

| ველი | ტიპი | ნაგულისხმევი | აღწერა |
|-------|------|---------|-------------|
| `paranoia` | `integer` | `1` | Paranoia დონე 1-4 |
| `tags` | `string[]` | `[]` | ტეგები ფილტრაციისა და dashboard-ის ჩვენებისთვის |
| `crs_id` | `integer` | -- | OWASP CRS-ის ორიგინალი რიცხვითი ID |
| `reference` | `string` | -- | URL CVE-ზე, OWASP-ის სტატიაზე ან დასაბუთებაზე |

### ველის ცნობარი

`field` მნიშვნელობა განსაზღვრავს HTTP მოთხოვნის რომელი ნაწილი შემოწმდება:

| ველი | ამოწმებს |
|-------|----------|
| `path` | მოთხოვნის URI path (query string-ის გარეშე) |
| `query` | Query string (ყველა პარამეტრი, გაშიფრული) |
| `body` | მოთხოვნის body (გაშიფრული) |
| `headers` | ყველა მოთხოვნის header (სახელი: მნიშვნელობა) |
| `user_agent` | მხოლოდ User-Agent header |
| `cookies` | მოთხოვნის cookies |
| `method` | HTTP მეთოდი (GET, POST, PUT და სხვ.) |
| `content_type` | Content-Type header |
| `content_length` | Content-Length მნიშვნელობა (რიცხვით შედარებისთვის) |
| `path_length` | URI path-ის სიგრძე (რიცხვით შედარებისთვის) |
| `query_arg_count` | query პარამეტრების რაოდენობა (რიცხვით შედარებისთვის) |
| `all` | ყველა ზემოხსენებული ველი გაერთიანებული |

### ოპერატორის ცნობარი

`operator` მნიშვნელობა განსაზღვრავს `value`-ის შემოწმებულ ველთან შემჯამების გზას:

| ოპერატორი | აღწერა | მნიშვნელობის ფორმატი |
|----------|-------------|--------------|
| `regex` | PCRE-თავსებადი regular expression | Regex შაბლონი |
| `contains` | ველი შეიცავს ლიტერალ სტრიქონს | ლიტერალი სტრიქონი |
| `equals` | ველი ზუსტად უდრის მნიშვნელობას (case-sensitive) | ლიტერალი სტრიქონი |
| `not_in` | ველის მნიშვნელობა სიაში არ არის | მძიმ-გამოყოფილი სია |
| `gt` | ველის მნიშვნელობა (რიცხვი) მეტია | რიცხვ-სტრიქონი |
| `lt` | ველის მნიშვნელობა (რიცხვი) ნაკლებია | რიცხვ-სტრიქონი |
| `ge` | ველის მნიშვნელობა (რიცხვი) მეტი ან ტოლია | რიცხვ-სტრიქონი |
| `le` | ველის მნიშვნელობა (რიცხვი) ნაკლები ან ტოლია | რიცხვ-სტრიქონი |
| `detect_sqli` | SQL injection-ის გამოვლენა libinjection-ის გავლით | `"true"` ან `""` |
| `detect_xss` | XSS-ის გამოვლენა libinjection-ის გავლით | `"true"` ან `""` |
| `pm_from_file` | სიტყვ-სია-ფაილთან ფრაზ-შემჯამება | ფაილ-სახელი `owasp-crs/data/`-ში |
| `pm` | შიდა სიასთან ფრაზ-შემჯამება | მძიმ-გამოყოფილი ფრაზები |

### ქმედებ-ცნობარი

`action` მნიშვნელობა განსაზღვრავს წეს-შემჯამებისას ქმედებას:

| ქმედება | აღწერა |
|--------|-------------|
| `block` | მოთხოვნის 403 Forbidden პასუხით უარყოფა |
| `log` | მოთხოვნის გაშვება, მაგრამ შემჯამების ჟურნალირება (მონიტორინგის რეჟიმი) |
| `allow` | მოთხოვნის ცალსახა გაშვება (სხვა წესებს გადაფარავს) |
| `deny` | `block`-ის ალიასი |
| `redirect` | მოთხოვნის გადამისამართება (ძრავ-სპეციფიკური კონფიგურაცია) |
| `drop` | კავშირის ჩუმ-ჩუმად გაწყვეტა |

::: tip
ახალი წესები `action: log`-ით დაიწყე `action: block`-ზე გადასვლამდე მცდარ-დადებითებისთვის სამონიტორინგოდ.
:::

### ID-ის სახელ-სივრცის კონვენცია

წეს-ID-ები დადგენილ prefix-კონვენციას უნდა მიჰყვეს:

| დირექტორია | ID prefix | მაგალითი |
|-----------|-----------|---------|
| `owasp-crs/` | `CRS-<number>` | `CRS-942100` |
| `modsecurity/` | `MODSEC-<CATEGORY>-<NNN>` | `MODSEC-IP-001` |
| `cve-patches/` | `CVE-<YEAR>-<SHORT>-<NNN>` | `CVE-2021-LOG4J-001` |
| `custom/` | `CUSTOM-<CATEGORY>-<NNN>` | `CUSTOM-API-001` |

### სრული მაგალითი

```yaml
version: "1.0"
description: "Application-specific access control rules"
source: "custom"
license: "Apache-2.0"

rules:
  - id: "CUSTOM-API-001"
    name: "Block access to internal admin API"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)^/internal/"
    action: "block"
    tags: ["custom", "access-control"]

  - id: "CUSTOM-BOT-001"
    name: "Log suspicious automated tool user-agents"
    category: "scanner"
    severity: "medium"
    paranoia: 2
    field: "user_agent"
    operator: "regex"
    value: "(?i)(masscan|zgrab|python-requests/|go-http-client)"
    action: "log"
    tags: ["custom", "bot", "scanner"]

  - id: "CUSTOM-RATE-001"
    name: "Block requests with excessive query parameters"
    category: "dos"
    severity: "medium"
    paranoia: 1
    field: "query_arg_count"
    operator: "gt"
    value: "50"
    action: "block"
    tags: ["custom", "dos"]
```

### წეს-ვალიდაცია

წეს-ფაილების განასახებამდე ვალიდაცია:

```bash
# Validate all rules
python rules/tools/validate.py rules/

# Validate a specific file
python rules/tools/validate.py rules/custom/myapp.yaml
```

ვალიდატორი ამოწმებს:
- სავალდებულო ველები მოიძებნება
- ყველა ფაილში წეს-ID-ის დუბლიკატები არ არის
- სიმძიმისა და ქმედების მნიშვნელობები სწორია
- Paranoia დონეები 1-4 დიაპაზონში მოიძებნება
- Regex-ები სწორად კომპილირდება
- რიცხვითი ოპერატორები სტრიქონ-მნიშვნელობებთან არ გამოიყენება

### შემდეგი ნაბიჯები

- [ჩაშენებული წესები](#builtin-rules) -- OWASP CRS-ისა და CVE პაჩ-წესების კვლევა
- [მომხმარებლის წესები](#custom-rules) -- საკუთარი წესების ნაბიჯ-ნაბიჯ დაწერა
- [წეს-ძრავის მიმოხილვა](/ka/waf/rules/) -- გამოვლენის პაიფლაინის წეს-დამუშავება

---

## ჩაშენებული წესები {#builtin-rules}

WAF სამ კატეგორიაში 398 წინასწარ-შემუშავებულ წეს-ს მოიცავს, პლუს 10+ გამოვლენის შემოწმება ბინარაში კომპილირებული. ერთად, ისინი OWASP Top 10-ისა და ცნობილი CVE exploit-ების ყოვლისმომცველ გადაფარვას გვაძლევს.

### OWASP Core Rule Set (310 წესი)

OWASP CRS წესები [OWASP ModSecurity Core Rule Set v4](https://github.com/coreruleset/coreruleset)-დან WAF-ის native YAML ფორმატში გადაყვანილია. ისინი ვებ-შეტევების ყველაზე გავრცელებულ ვექტორებს მოიცავს:

| ფაილი | CRS ID-ები | წესები | კატეგორია |
|------|---------|-------|----------|
| `sqli.yaml` | 942xxx | ~87 | SQL injection |
| `xss.yaml` | 941xxx | ~41 | Cross-site scripting |
| `rce.yaml` | 932xxx | ~30 | Remote code execution |
| `lfi.yaml` | 930xxx | ~20 | Local file inclusion |
| `rfi.yaml` | 931xxx | ~12 | Remote file inclusion |
| `php-injection.yaml` | 933xxx | ~18 | PHP injection |
| `java-injection.yaml` | 944xxx | ~15 | Java / Expression Language injection |
| `generic-attack.yaml` | 934xxx | ~12 | Node.js, SSI, HTTP splitting |
| `scanner-detection.yaml` | 913xxx | ~10 | Security scanner UA გამოვლენა |
| `protocol-enforcement.yaml` | 920xxx | ~15 | HTTP პროტოკოლ-შესაბამისობა |
| `protocol-attack.yaml` | 921xxx | ~10 | Request smuggling, CRLF injection |
| `multipart-attack.yaml` | 922xxx | ~8 | Multipart bypass |
| `method-enforcement.yaml` | 911xxx | ~5 | HTTP მეთოდ-allowlist |
| `session-fixation.yaml` | 943xxx | ~6 | Session fixation |
| `web-shells.yaml` | 955xxx | ~8 | Web shell გამოვლენა |
| `response-*.yaml` | 950-956xxx | ~13 | პასუხ-ინსპექტირება |

#### სიტყვ-სია მონაცემ-ფაილები

OWASP CRS წესები `rules/owasp-crs/data/`-ში შენახული 20+ სიტყვ-სია-ფაილის წინააღმდეგ ფრაზ-შემჯამებას (`pm_from_file`) იყენებს:

- `scanners-user-agents.data` -- ცნობილი სკანერ-user-agent სტრიქონები
- `lfi-os-files.data` -- სენსიტიური OS-ის ფაილ-გზები
- `sql-errors.data` -- მონაცემთა ბაზის შეცდომა-შეტყობინების შაბლონები
- და სხვ.

### ModSecurity საზოგადოებრივი წესები (46 წესი)

ხელ-ნაწერი წესები OWASP CRS-ის მიერ სრულად მოუცველი საფრთხის კატეგორიებისთვის:

| ფაილი | წესები | კატეგორია |
|------|-------|----------|
| `ip-reputation.yaml` | ~15 | ბოტ/სკანერ/proxy IP-ის გამოვლენა |
| `dos-protection.yaml` | ~12 | DoS-ი და არანორმალური მოთხოვნ-შაბლონები |
| `data-leakage.yaml` | ~10 | PII-სა და სერთიფიკატ-გაჟონვის გამოვლენა |
| `response-checks.yaml` | ~9 | პასუხ-body-ის ინსპექტირება |

### CVE ვირტუალური პაჩები (39 წესი)

მაღალ-პროფილიანი CVE-ებისთვის სამიზნე გამოვლენის წესები. ეს ვირტუალური პაჩებად მოქმედებს, exploit-მცდელობებს დაუცველ პროგრამებამდე მისვლამდე ბლოკავს:

| ფაილი | CVE(ები) | აღწერა |
|------|--------|-------------|
| `2021-log4shell.yaml` | CVE-2021-44228, CVE-2021-45046 | Apache Log4j RCE JNDI-ის ძებნის გავლით |
| `2022-spring4shell.yaml` | CVE-2022-22965, CVE-2022-22963 | Spring Framework RCE |
| `2022-text4shell.yaml` | CVE-2022-42889 | Apache Commons Text RCE |
| `2023-moveit.yaml` | CVE-2023-34362, CVE-2023-36934 | MOVEit Transfer SQL injection |
| `2024-xz-backdoor.yaml` | CVE-2024-3094 | XZ Utils backdoor-ის გამოვლენა |
| `2024-recent.yaml` | სხვადასხვა | 2024 მაღალ-პროფილიანი CVE-ები |
| `2025-recent.yaml` | სხვადასხვა | 2025 მაღალ-პროფილიანი CVE-ები |

::: tip
CVE პაჩ-წესები ნაგულისხმევად paranoia დონე 1-ზე დაყენებულია, ანუ ყველა კონფიგურაციაში აქტიურია. მათთვის მცდარ-დადებითების ძალიან დაბალი მაჩვენებელია, რადგან სპეციფიკური exploit payload-ებს სამიზნედ ისახავს.
:::

### ჩაშენებული გამოვლენის შემოწმებები

YAML წესებთან ერთად WAF ბინარაში კომპილირებულ გამოვლენის შემოწმებებს შეიცავს. ეს გამოვლენის პაიფლაინის სპეციალურ ფაზებში სრულდება:

| ფაზა | შემოწმება | აღწერა |
|-------|---------|-------------|
| 1-4 | IP Allowlist/Blocklist | CIDR-ზე დაფუძნებული IP-ის ფილტრაცია |
| 5 | CC/DDoS Rate Limiter | IP-ის მიხედვით სრიალ-ფანჯრის rate limiting |
| 6 | სკანერ-გამოვლენა | დაუცველობ-სკანერ-fingerprints (Nmap, Nikto და სხვ.) |
| 7 | ბოტ-გამოვლენა | მავნე ბოტები, AI crawlers, headless ბრაუზერები |
| 8 | SQL Injection | libinjection + regex შაბლონები |
| 9 | XSS | libinjection + regex შაბლონები |
| 10 | RCE / ბრძანებ-ინექცია | OS ბრძანებ-ინექციის შაბლონები |
| 11 | Directory Traversal | Path traversal (`../`) გამოვლენა |
| 14 | სენსიტიური მონაცემი | Aho-Corasick მრავალ-შაბლონ PII/სერთიფიკატ-გამოვლენა |
| 15 | ანტი-Hotlinking | ჰოსტ-მიხედვით Referer-ზე დაფუძნებული ვალიდაცია |
| 16 | CrowdSec | Bouncer გადაწყვეტილებები + AppSec ინსპექტირება |

### წესების განახლება

წესები შეტანილი ხელსაწყოებით upstream-წყაროებიდან სინქრონიზებული შეიძლება:

```bash
# Check for updates
python rules/tools/sync.py --check

# Sync OWASP CRS to a specific release
python rules/tools/sync.py --source owasp-crs --output rules/owasp-crs/ --tag v4.10.0

# Sync to latest
python rules/tools/sync.py --source owasp-crs --output rules/owasp-crs/

# Hot-reload after updating
prx-waf rules reload
```

### წეს-სტატისტიკა

მიმდინარე წეს-სტატისტიკის CLI-ის გავლით ნახვა:

```bash
prx-waf rules stats
```

მაგალითი-გამოტანა:

```
Rule Statistics
===============
  OWASP CRS:    310 rules (21 files)
  ModSecurity:   46 rules (4 files)
  CVE Patches:   39 rules (7 files)
  Custom:         3 rules (1 file)
  ─────────────────────────
  Total:        398 rules (33 files)

  Enabled:      395
  Disabled:       3
  Paranoia 1:   280
  Paranoia 2:    78
  Paranoia 3:    30
  Paranoia 4:    10
```

### შემდეგი ნაბიჯები

- [მომხმარებლის წესები](#custom-rules) -- საკუთარი წესების დაწერა
- [YAML სინტაქსი](#yaml-syntax) -- წეს-სქემის სრული ცნობარი
- [წეს-ძრავის მიმოხილვა](/ka/waf/rules/) -- პაიფლაინის წეს-შეფასება

---

## მომხმარებლის წესები {#custom-rules}

WAF კონკრეტული პროგრამისთვის მომხმარებლის გამოვლენის წესების დაწერას ამარტივებს. მომხმარებლის წესები YAML-ში დაიწერება და `rules/custom/` დირექტორიაში მოიქცევა.

### დაწყება

1. ახალი YAML ფაილის შექმნა `rules/custom/`-ში:

```bash
cp rules/custom/example.yaml rules/custom/myapp.yaml
```

2. [YAML წეს-სქემის](#yaml-syntax) მიხედვით ფაილის რედაქტირება.

3. განასახებამდე ვალიდაცია:

```bash
python rules/tools/validate.py rules/custom/myapp.yaml
```

4. წესები ავტომატურად hot-reload ხდება, ან ხელით-reload-ის გამოძახება:

```bash
prx-waf rules reload
```

### მაგალითი: შიდა გზებზე წვდომის ბლოკვა

შიდა API endpoint-ებზე გარე წვდომის თავიდან აცილება:

```yaml
version: "1.0"
description: "Block access to internal paths"

rules:
  - id: "CUSTOM-ACCESS-001"
    name: "Block internal API endpoints"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)^/(internal|_debug|_profiler|actuator)/"
    action: "block"
    tags: ["custom", "access-control"]
```

### მაგალითი: საეჭვო User-Agent-ების გამოვლენა

ავტომატიზირებული ხელსაწყოებიდან მოთხოვნების მონიტორინგისთვის ჟურნალირება:

```yaml
  - id: "CUSTOM-BOT-001"
    name: "Log suspicious automated tool user-agents"
    category: "scanner"
    severity: "medium"
    paranoia: 2
    field: "user_agent"
    operator: "regex"
    value: "(?i)(masscan|zgrab|python-requests/|go-http-client|curl/)"
    action: "log"
    tags: ["custom", "bot", "scanner"]
```

### მაგალითი: Query პარამეტრებით Rate Limiting

ზედმეტი query პარამეტრების მქონე მოთხოვნების ბლოკვა (DoS შეტევებში გავრცელებული):

```yaml
  - id: "CUSTOM-DOS-001"
    name: "Block excessive query parameters"
    category: "dos"
    severity: "medium"
    paranoia: 1
    field: "query_arg_count"
    operator: "gt"
    value: "50"
    action: "block"
    tags: ["custom", "dos"]
```

### მაგალითი: კონკრეტული ფაილ-გაფართოებების ბლოკვა

Backup-ისა ან კონფიგ-ფაილებზე წვდომის თავიდან აცილება:

```yaml
  - id: "CUSTOM-FILE-001"
    name: "Block access to backup and config files"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)\\.(bak|backup|old|orig|sql|tar|gz|zip|7z|rar|conf|env|ini|log)$"
    action: "block"
    tags: ["custom", "access-control", "file-extension"]
```

### მაგალითი: Credential Stuffing-ის გამოვლენა

სწრაფ-ცეცხლის შესვლ-მცდელობების გამოვლენა (ჩაშენებულ rate limiter-თან ერთად სასარგებლო):

```yaml
  - id: "CUSTOM-AUTH-001"
    name: "Log login endpoint access for monitoring"
    category: "access-control"
    severity: "low"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)^/(api/)?(login|signin|authenticate|auth/token)"
    action: "log"
    tags: ["custom", "authentication", "monitoring"]
```

### მაგალითი: CVE ვირტუალური პაჩი

კონკრეტული დაუცველობისთვის სწრაფი ვირტუალური პაჩის შექმნა:

```yaml
  - id: "CUSTOM-CVE-001"
    name: "Virtual patch for MyApp RCE (CVE-2026-XXXXX)"
    category: "rce"
    severity: "critical"
    paranoia: 1
    field: "body"
    operator: "regex"
    value: "(?i)\\$\\{jndi:(ldap|rmi|dns)://[^}]+\\}"
    action: "block"
    tags: ["custom", "cve", "rce"]
    reference: "https://nvd.nist.gov/vuln/detail/CVE-2026-XXXXX"
```

### Rhai სკრიპტების გამოყენება რთული ლოგიკისთვის

შაბლონ-შემჯამებაზე მეტი მოთხოვნის მქონე წესებისთვის WAF ფაზა 12-ში Rhai სკრიპტინგს მხარს უჭერს:

```rhai
// rules/custom/scripts/geo-block.rhai
// Block requests from specific countries during maintenance
fn check(ctx) {
    let path = ctx.path;
    let country = ctx.geo_country;

    if path.starts_with("/maintenance") && country != "US" {
        return block("Maintenance mode: US-only access");
    }

    allow()
}
```

::: info
Rhai სკრიპტები sandbox-ის გარემოში სრულდება. მათ ფაილ-სისტემაზე, ქსელზე ან მოთხოვნ-კონტექსტის გარეთ სისტემ-რესურსებზე წვდომა არ შეუძლიათ.
:::

### საუკეთესო პრაქტიკები

1. **`action: log`-ით დაიწყე** -- ბლოკვამდე ჩართვამდე მცდარ-დადებითებს ადრე გამოვლენისთვის მონიტორინგი.

2. **სპეციფიკური regex-ის anchors-ების გამოყენება** -- ნაწილობრივ შემჯამებებისგან მიმდინარე მცდარ-დადებითებისთვის `^` და `$`-ის გამოყენება.

3. **შესაბამისი paranoia დონეების დაყენება** -- წესი ლეგიტიმური ტრაფიკის შემჯამების საშუალება თუ მისცემს, 1-ის ნაცვლად paranoia 2 ან 3-ად დაყენება ბლოკვის ნაცვლად.

4. **არა-ჩამჭერი ჯგუფების გამოყენება** -- სიცხადისა და შესრულებისთვის `(...)` ნაცვლად `(?:...)`-ის გამოყენება.

5. **აღწერითი ტეგების დამატება** -- ტეგები ადმინ UI-ში ჩნდება და უსაფრთხოების მოვლენების ფილტრაციაში ეხმარება.

6. **ცნობარ-URL-ების შეტანა** -- `reference` URL-ის დამატება შესაბამის CVE-ზე, OWASP-ის სტატიაზე ან შიდა დოკუმენტაციაზე.

7. **Regex-ის ტესტირება** -- განასახებამდე regex-შაბლონების ვალიდაცია:

```bash
python3 -c "import re; re.compile('your_pattern')"
```

8. **განასახებამდე ვალიდაცია** -- ყოველთვის ვალიდატორის გაშვება:

```bash
python rules/tools/validate.py rules/custom/
```

### CLI-ის გავლით იმპორტი

CLI-ის გამოყენებით ფაილებიდან ან URL-ებიდან წესების იმპორტი:

```bash
# Import from a local file
prx-waf rules import /path/to/rules.yaml

# Import from a URL
prx-waf rules import https://example.com/rules/custom.yaml

# Validate a rule file
prx-waf rules validate /path/to/rules.yaml
```

### ModSecurity წესების იმპორტი

არსებული ModSecurity `.conf` წესების WAF-ის YAML ფორმატში გადაყვანა:

```bash
python rules/tools/modsec2yaml.py input.conf output.yaml
```

::: warning
ModSecurity-ის კონვერტერი SecRule დირექტივების ბაზისურ ქვეჯგუფს (ARGS, REQUEST_HEADERS, REQUEST_URI, REQUEST_BODY) მხარს უჭერს. Chaining-ის ან Lua სკრიპტებიანი რთული ModSecurity წესები არ მხარდაჭერილია და ხელით ხელახლა-დაწერა სჭირდება.
:::

### შემდეგი ნაბიჯები

- [YAML სინტაქსი](#yaml-syntax) -- წეს-სქემის სრული ცნობარი
- [ჩაშენებული წესები](#builtin-rules) -- ახალი წესების დაწერამდე არსებულ წესებთან გაცნობა
- [წეს-ძრავის მიმოხილვა](/ka/waf/rules/) -- პაიფლაინში წეს-შეფასების გაგება
