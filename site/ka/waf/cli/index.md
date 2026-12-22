---
title: CLI ბრძანებ-ცნობარი
description: "WAF-ის ყველა CLI ბრძანებისა და ქვე-ბრძანების სრული ცნობარი. სერვერ-მართვა, წეს-ოპერაციები, CrowdSec ინტეგრაცია და ბოტ-გამოვლენა."
---
# CLI ბრძანებ-ცნობარი

`waf` ბრძანებ-ხაზ-ინტერფეისი სერვერ-მართვის, წეს-ოპერაციების, CrowdSec ინტეგრაციისა და ბოტ-გამოვლენის ბრძანებებს გვაძლევს.

## გლობალური პარამეტრები

| ნიშანი | ნაგულისხმევი | აღწერა |
|------|---------|-------------|
| `-c, --config <FILE>` | `configs/default.toml` | TOML კონფ-ფაილის გზა |

```bash
waf -c /etc/waf/config.toml <COMMAND>
```

## სერვერ-ბრძანებები

| ბრძანება | აღწერა |
|---------|-------------|
| `waf run` | Reverse proxy + მართვ-API-ის გაშვება (გამუდმებით ბლოკავს) |
| `waf migrate` | მხოლოდ მონაცემ-ბაზ-მიგრაციების გაშვება |
| `waf seed-admin` | ნაგულისხმევი ადმინ-მომხმარებლის შექმნა (admin/admin) |

```bash
# Start the server
waf -c configs/default.toml run

# Run migrations before first start
waf -c configs/default.toml migrate

# Create admin user
waf -c configs/default.toml seed-admin
```

::: tip
პირველ-ჯერადი გამართვისთვის `run`-მდე `migrate` და `seed-admin` გაუშვი. შემდეგი სტარტები მხოლოდ `run`-ს საჭიროებს -- მიგრაციები ავტომატურად მოწმდება.
:::

## წეს-მართვა

გამოვლენ-წეს-მართვის ბრძანებები. ყველა წეს-ბრძანება კონფიგურირებულ წეს-დირექტორიაზე ოპერირებს.

| ბრძანება | აღწერა |
|---------|-------------|
| `waf rules list` | ყველა ჩატვირთული წეს-ის ჩამოთვლა |
| `waf rules list --category <CAT>` | კატეგორიის მიხედვით ფილტრაცია |
| `waf rules list --source <SRC>` | წყაროს მიხედვით ფილტრაცია |
| `waf rules info <RULE-ID>` | წეს-ის შესახებ დეტალური ინფო |
| `waf rules enable <RULE-ID>` | გამორთული წეს-ის ჩართვა |
| `waf rules disable <RULE-ID>` | წეს-ის გამორთვა |
| `waf rules reload` | ყველა წეს-ის დისკიდან hot-reload |
| `waf rules validate <PATH>` | წეს-ფაილ-სისწორის ვალიდაცია |
| `waf rules import <PATH\|URL>` | ფაილიდან ან URL-იდან წეს-ის იმპორტი |
| `waf rules export [--format yaml]` | მიმდინარე წეს-ნაკრების ექსპორტი |
| `waf rules update` | დისტ-წყაროებიდან უახლესი წეს-ების ამოღება |
| `waf rules search <QUERY>` | სახელის ან აღწერის მიხედვით ძებნა |
| `waf rules stats` | წეს-სტატისტიკის ჩვენება |

### მაგალითები

```bash
# List all SQL injection rules
waf rules list --category sqli

# List OWASP CRS rules
waf rules list --source owasp

# Show details for a specific rule
waf rules info CRS-942100

# Disable a rule causing false positives
waf rules disable CRS-942100

# Hot-reload after editing rules
waf rules reload

# Validate custom rules before deploying
waf rules validate rules/custom/myapp.yaml

# Import rules from a URL
waf rules import https://example.com/rules/custom.yaml

# Export all rules as YAML
waf rules export --format yaml > all-rules.yaml

# View statistics
waf rules stats
```

## წეს-წყარო-მართვა

დისტ-წეს-წყაროების მართვის ბრძანებები.

| ბრძანება | აღწერა |
|---------|-------------|
| `waf sources list` | კონფ-წეს-წყაროების ჩამოთვლა |
| `waf sources add <NAME> <URL>` | დისტ-წეს-წყაროს დამატება |
| `waf sources remove <NAME>` | წეს-წყაროს ამოღება |
| `waf sources update [NAME]` | კონკრ-წყაროდან (ან ყველაიდან) უახლესის ამოღება |
| `waf sources sync` | ყველა დისტ-წყაროს სინქრონიზება |

### მაგალითები

```bash
# List all sources
waf sources list

# Add a custom source
waf sources add my-rules https://example.com/rules/latest.yaml

# Sync all sources
waf sources sync

# Update a specific source
waf sources update owasp-crs
```

## CrowdSec ინტეგრაცია

CrowdSec-ის საფრთხ-ინტელ-ინტეგრ-მართვის ბრძანებები.

| ბრძანება | აღწერა |
|---------|-------------|
| `waf crowdsec status` | CrowdSec ინტეგრ-სტატუსის ჩვენება |
| `waf crowdsec decisions` | LAPI-ის აქტიური გადაწყვეტილებების ჩამოთვლა |
| `waf crowdsec test` | LAPI-კავშირ-ტესტი |
| `waf crowdsec setup` | ინტერაქტიული CrowdSec-გამართვ-wizard |

### მაგალითები

```bash
# Check integration status
waf crowdsec status

# List active block/captcha decisions
waf crowdsec decisions

# Test connectivity to CrowdSec LAPI
waf crowdsec test

# Run the setup wizard
waf crowdsec setup
```

## ბოტ-გამოვლენა

ბოტ-გამოვლენ-წეს-მართვის ბრძანებები.

| ბრძანება | აღწერა |
|---------|-------------|
| `waf bot list` | ცნობილი ბოტ-სიგნატურების ჩამოთვლა |
| `waf bot add <PATTERN> [--action ACTION]` | ბოტ-გამოვლენ-შაბლონის დამატება |
| `waf bot remove <PATTERN>` | ბოტ-გამოვლენ-შაბლონის ამოღება |
| `waf bot test <USER-AGENT>` | user-agent-ის ბოტ-წეს-ებთან ტესტი |

### მაგალითები

```bash
# List all bot signatures
waf bot list

# Add a new bot pattern
waf bot add "(?i)my-bad-bot" --action block

# Add a bot pattern in log-only mode
waf bot add "(?i)suspicious-crawler" --action log

# Test a user-agent string
waf bot test "Mozilla/5.0 (compatible; Googlebot/2.1)"

# Remove a bot pattern
waf bot remove "(?i)my-bad-bot"
```

## გამოყენების შაბლონები

### პირველ-ჯერადი გამართვა

```bash
# 1. Run migrations
waf -c configs/default.toml migrate

# 2. Create admin user
waf -c configs/default.toml seed-admin

# 3. Start the server
waf -c configs/default.toml run
```

### წეს-მოვლის სამუშაო ნაკადი

```bash
# 1. Check for upstream rule updates
waf rules update

# 2. Validate after update
waf rules validate rules/

# 3. Review changes
waf rules stats

# 4. Hot-reload
waf rules reload
```

### CrowdSec ინტეგრ-გამართვა

```bash
# 1. Run the setup wizard
waf crowdsec setup

# 2. Test connectivity
waf crowdsec test

# 3. Verify decisions are flowing
waf crowdsec decisions
```

## შემდეგი ნაბიჯები

- [სწრაფი დაწყება](/ka/waf/getting-started/installation#quickstart) -- WAF-ის დაწყება
- [წეს-ძრავა](/ka/waf/rules/) -- გამოვლენის პაიფლაინის გაგება
- [კონფ-ცნობარი](/ka/waf/configuration/#reference) -- ყველა კონფ-გასაღები
