---
title: CLI 레퍼런스
description: prx 명령줄 인터페이스의 전체 레퍼런스입니다.
---
# CLI 레퍼런스

`prx` 바이너리는 모든 PRX 작업의 단일 진입점입니다 -- 대화형 채팅, 데몬 관리, 채널 관리, 시스템 진단 등을 수행합니다.

## 전역 플래그

이 플래그는 모든 하위 명령에서 사용할 수 있습니다.

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--config` | `-c` | `~/.config/prx/config.toml` | 설정 파일 경로 |
| `--log-level` | `-l` | `info` | 로그 상세도: `trace`, `debug`, `info`, `warn`, `error` |
| `--no-color` | | `false` | 색상 출력 비활성화 |
| `--quiet` | `-q` | `false` | 비필수 출력 억제 |
| `--help` | `-h` | | 도움말 정보 출력 |
| `--version` | `-V` | | 버전 출력 |

## 명령어

| 명령어 | 설명 |
|--------|------|
| [`prx agent`](#agent) | 단일 턴 LLM 상호작용 (파이프 친화적) |
| [`prx chat`](#chat) | 스트리밍 및 기록을 포함한 풍부한 터미널 채팅 |
| [`prx daemon`](#daemon) | 전체 PRX 런타임 시작 (게이트웨이 + 채널 + 크론 + 진화) |
| [`prx gateway`](#gateway) | 독립형 HTTP/WebSocket 게이트웨이 서버 |
| [`prx onboard`](#onboard) | 대화형 설정 마법사 |
| [`prx channel`](#channel) | 채널 관리 (목록, 추가, 제거, 시작, 진단) |
| [`prx cron`](#cron) | 크론 작업 관리 (목록, 추가, 제거, 일시 중지, 재개) |
| [`prx evolution`](#evolution) | 자기 진화 작업 (상태, 기록, 설정, 트리거) |
| [`prx auth`](#auth) | OAuth 프로필 관리 (로그인, 갱신, 로그아웃) |
| [`prx config`](#config) | 설정 작업 (스키마, 분할, 병합, 가져오기, 설정) |
| [`prx doctor`](#doctor) | 시스템 진단 (데몬 상태, 채널 상태, 모델 가용성) |
| [`prx service`](#service) | systemd/OpenRC 서비스 관리 (설치, 시작, 중지, 상태) |
| [`prx skills`](#skills) | 스킬 관리 (목록, 설치, 제거) |
| `prx status` | 시스템 상태 대시보드 |
| `prx models refresh` | 프로바이더 모델 카탈로그 새로 고침 |
| `prx providers` | 지원되는 모든 LLM 프로바이더 목록 |
| `prx completions` | 셸 자동 완성 생성 (bash, zsh, fish) |

## 빠른 예시

```bash
# 최초 설정
prx onboard

# 대화형 채팅 시작
prx chat

# 단일 턴 질의 (스크립트 가능)
echo "Summarize this file" | prx agent -f report.pdf

# 모든 서비스와 함께 데몬 시작
prx daemon

# 시스템 상태 점검
prx doctor
```

## 셸 자동 완성

셸에 맞는 자동 완성을 생성하여 프로필에 추가합니다:

```bash
# Bash
prx completions bash > ~/.local/share/bash-completion/completions/prx

# Zsh
prx completions zsh > ~/.zfunc/_prx

# Fish
prx completions fish > ~/.config/fish/completions/prx.fish
```

## 환경 변수

PRX는 다음 환경 변수를 인식합니다 (설정 파일 값을 재정의합니다):

| 변수 | 설명 |
|------|------|
| `PRX_CONFIG` | 설정 파일 경로 (`--config`과 동일) |
| `PRX_LOG` | 로그 수준 (`--log-level`과 동일) |
| `PRX_DATA_DIR` | 데이터 디렉터리 (기본값: `~/.local/share/prx`) |
| `ANTHROPIC_API_KEY` | Anthropic 프로바이더 API 키 |
| `OPENAI_API_KEY` | OpenAI 프로바이더 API 키 |
| `GOOGLE_API_KEY` | Google Gemini 프로바이더 API 키 |

## 관련 문서

- [설정 개요](/ko/prx/config/) -- 설정 파일 형식 및 옵션
- [시작하기](/ko/prx/getting-started/installation) -- 설치 안내
- [문제 해결](/ko/prx/troubleshooting/) -- 자주 발생하는 오류 및 해결 방법

---

## prx onboard {#onboard}

PRX를 처음 사용하기 위해 설정 마법사를 실행합니다. 마법사가 프로바이더 선택, API 키 설정, 채널 구성, 기본 설정을 안내합니다.

### 사용법

```bash
prx onboard [OPTIONS]
```

### 옵션

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--quick` | `-q` | `false` | 빠른 모드 -- 최소 프롬프트, 합리적인 기본값 |
| `--provider` | `-P` | | 프로바이더 사전 선택 (프로바이더 선택 단계 건너뛰기) |
| `--config` | `-c` | `~/.config/prx/config.toml` | 설정 파일 출력 경로 |
| `--force` | `-f` | `false` | 기존 설정 파일 덮어쓰기 |
| `--non-interactive` | | `false` | 비대화형 모드 (`--provider` 및 키용 환경 변수 필요) |

### 마법사 단계

대화형 마법사가 다음 단계를 안내합니다:

1. **프로바이더 선택** -- 기본 LLM 프로바이더 선택 (Anthropic, OpenAI, Ollama 등)
2. **API 키 구성** -- API 키 입력 및 유효성 검사
3. **모델 선택** -- 선택한 프로바이더에서 기본 모델 선택
4. **채널 설정** (선택 사항) -- 하나 이상의 메시징 채널 구성
5. **메모리 백엔드** -- 대화 메모리 저장 위치 선택 (markdown, SQLite, PostgreSQL)
6. **보안** -- 페어링 코드 및 샌드박스 설정
7. **설정 검토** -- 생성된 설정 미리보기 및 확인

### 예시

```bash
# 전체 대화형 마법사
prx onboard

# Anthropic으로 빠른 설정
prx onboard --quick --provider anthropic

# 비대화형 (환경에서 API 키 가져오기)
export ANTHROPIC_API_KEY="sk-ant-..."
prx onboard --non-interactive --provider anthropic

# 사용자 지정 경로에 설정 작성
prx onboard --config /etc/prx/config.toml

# 마법사 다시 실행 (기존 설정 덮어쓰기)
prx onboard --force
```

### 빠른 모드

빠른 모드(`--quick`)는 선택적 단계를 건너뛰고 합리적인 기본값을 사용합니다:

- 메모리 백엔드: SQLite
- 보안: 샌드박스 활성화, 페어링 불필요
- 채널: 없음 (나중에 `prx channel add`로 추가)
- 진화: 비활성화 (나중에 설정에서 활성화)

작동하는 설정을 얻는 가장 빠른 방법입니다:

```bash
prx onboard --quick --provider ollama
```

### 설정 후

온보딩이 완료되면 다음을 수행할 수 있습니다:

```bash
# 설정 확인
prx doctor

# 채팅 시작
prx chat

# 더 많은 채널 추가
prx channel add

# 전체 데몬 시작
prx daemon
```

### 관련 문서

- [시작하기](/ko/prx/getting-started/quickstart) -- 빠른 시작 가이드
- [설정 개요](/ko/prx/config/) -- 설정 파일 형식 및 옵션
- [prx config](#config) -- 초기 설정 후 설정 수정
- [prx channel](#channel) -- 온보딩 후 채널 추가

---

## prx agent {#agent}

단일 턴 LLM 상호작용을 실행합니다. 에이전트는 하나의 프롬프트를 처리하고, 응답을 반환한 후 종료합니다. 스크립팅, 파이핑, 다른 도구와의 통합을 위해 설계되었습니다.

### 사용법

```bash
prx agent [OPTIONS] [PROMPT]
```

`PROMPT`를 생략하면 stdin에서 입력을 읽습니다.

### 옵션

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--provider` | `-P` | 설정 기본값 | 사용할 LLM 프로바이더 |
| `--model` | `-m` | 프로바이더 기본값 | 모델 식별자 |
| `--system` | `-s` | | 사용자 지정 시스템 프롬프트 |
| `--file` | `-f` | | 프롬프트 컨텍스트에 파일 첨부 |
| `--no-tools` | | `false` | 도구 사용 비활성화 |
| `--no-memory` | | `false` | 메모리 읽기 및 쓰기 비활성화 |
| `--json` | `-j` | `false` | 원시 JSON 응답 출력 |
| `--temperature` | `-t` | 프로바이더 기본값 | 샘플링 온도 (0.0 - 2.0) |
| `--max-tokens` | | 프로바이더 기본값 | 최대 응답 토큰 수 |
| `--timeout` | | `120` | 타임아웃(초) |

### 예시

```bash
# 간단한 질문
prx agent "What is the capital of France?"

# 분석을 위한 파이프 콘텐츠
cat error.log | prx agent "Summarize these errors"

# 파일 첨부
prx agent -f report.pdf "Summarize the key findings"

# 특정 모델 사용
prx agent -P anthropic -m claude-sonnet-4-20250514 "Explain quantum entanglement"

# 스크립팅을 위한 JSON 출력
prx agent --json "List 5 programming languages" | jq '.content'

# 다른 명령어와 체이닝
git diff HEAD~1 | prx agent "Write a commit message for this diff"
```

### Stdin 대 인수

프롬프트는 위치 인수 또는 stdin을 통해 제공할 수 있습니다. 둘 다 있으면 연결됩니다 (stdin 콘텐츠가 먼저, 그다음 인수가 지시사항으로).

```bash
# 인수만
prx agent "Hello"

# stdin만
echo "Hello" | prx agent

# 둘 다: stdin을 컨텍스트로, 인수를 지시사항으로
cat data.csv | prx agent "Find anomalies in this dataset"
```

### 파일 첨부

`--file` 플래그는 프롬프트 컨텍스트에 파일 내용을 추가합니다. 여러 파일을 첨부할 수 있습니다:

```bash
prx agent -f src/main.rs -f src/lib.rs "Review this code for bugs"
```

지원되는 파일 유형에는 텍스트 파일, PDF, 이미지(비전 지원 모델의 경우), 일반적인 문서 형식이 포함됩니다.

### 종료 코드

| 코드 | 의미 |
|------|------|
| `0` | 성공 |
| `1` | 일반 오류 (잘못된 설정, 네트워크 장애) |
| `2` | 타임아웃 초과 |
| `3` | 프로바이더 오류 (속도 제한, 인증 실패) |

### 관련 문서

- [prx chat](#chat) -- 대화형 멀티 턴 채팅
- [프로바이더 개요](/ko/prx/providers/) -- 지원되는 LLM 프로바이더
- [도구 개요](/ko/prx/tools/) -- 에이전트 실행 중 사용 가능한 도구

---

## prx chat {#chat}

터미널에서 스트리밍 응답, 대화 기록, 전체 도구 접근이 가능한 대화형 채팅 세션을 시작합니다.

### 사용법

```bash
prx chat [OPTIONS]
```

### 옵션

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--provider` | `-P` | 설정 기본값 | 사용할 LLM 프로바이더 (예: `anthropic`, `openai`, `ollama`) |
| `--model` | `-m` | 프로바이더 기본값 | 모델 식별자 (예: `claude-sonnet-4-20250514`, `gpt-4o`) |
| `--system` | `-s` | | 사용자 지정 시스템 프롬프트 (설정 재정의) |
| `--session` | `-S` | 새 세션 | 이름이 지정된 세션 재개 |
| `--no-tools` | | `false` | 이 세션에서 도구 사용 비활성화 |
| `--no-memory` | | `false` | 메모리 읽기 및 쓰기 비활성화 |
| `--no-stream` | | `false` | 스트리밍 대신 전체 응답 대기 |
| `--max-turns` | | 무제한 | 자동 종료까지 최대 대화 턴 수 |
| `--temperature` | `-t` | 프로바이더 기본값 | 샘플링 온도 (0.0 - 2.0) |

### 대화형 컨트롤

채팅 세션 내에서 다음 키보드 단축키를 사용할 수 있습니다:

| 키 | 동작 |
|----|------|
| `Enter` | 메시지 전송 |
| `Shift+Enter` 또는 `\` 후 `Enter` | 줄 바꿈 (멀티라인 입력) |
| `Up` / `Down` | 메시지 기록 탐색 |
| `Ctrl+C` | 현재 생성 취소 |
| `Ctrl+D` | 채팅 세션 종료 |
| `Ctrl+L` | 화면 지우기 |

### 슬래시 명령어

채팅 입력에서 직접 이 명령어를 입력할 수 있습니다:

| 명령어 | 설명 |
|--------|------|
| `/help` | 사용 가능한 명령어 표시 |
| `/model <name>` | 세션 중 모델 전환 |
| `/provider <name>` | 세션 중 프로바이더 전환 |
| `/system <prompt>` | 시스템 프롬프트 업데이트 |
| `/clear` | 대화 기록 초기화 |
| `/save [name]` | 현재 세션 저장 |
| `/load <name>` | 저장된 세션 불러오기 |
| `/sessions` | 저장된 세션 목록 |
| `/tools` | 사용 가능한 도구 목록 |
| `/exit` | 채팅 종료 |

### 예시

```bash
# 기본 설정으로 시작
prx chat

# 특정 모델 사용
prx chat --provider anthropic --model claude-sonnet-4-20250514

# 이전 세션 재개
prx chat --session project-planning

# 로컬 모델로 빠른 질문
prx chat --provider ollama --model llama3

# 10턴으로 제한 (스크립트 워크플로에 유용)
prx chat --max-turns 10
```

### 세션 관리

채팅 세션은 종료 시 자동으로 저장됩니다. 각 세션은 다음을 기록합니다:

- 대화 메시지 (사용자 + 어시스턴트)
- 도구 호출 및 결과
- 사용된 프로바이더 및 모델
- 타임스탬프 및 지속 시간

세션은 PRX 데이터 디렉터리(기본값: `~/.local/share/prx/sessions/`)에 저장됩니다.

```bash
# 모든 세션 목록
prx chat --session ""  # 빈 이름은 세션을 나열합니다

# 이름으로 재개
prx chat --session my-project
```

### 멀티라인 입력

긴 프롬프트의 경우 멀티라인 모드를 사용합니다. `Shift+Enter`를 눌러 전송하지 않고 줄 바꿈을 삽입합니다. 프롬프트 표시가 `>`에서 `...`로 변경되어 멀티라인 모드임을 나타냅니다.

또는 파일에서 입력을 파이프할 수 있습니다:

```bash
# 채팅은 여전히 대화형으로 열리며, 파일 내용이 첫 번째 메시지로 사용됩니다
prx chat < prompt.txt
```

### 프로바이더 및 모델 재정의

`--provider`와 `--model` 플래그는 세션 기간 동안 설정 파일의 기본값을 재정의합니다. 슬래시 명령어를 사용하여 세션 중에 전환할 수도 있습니다.

```bash
# OpenAI로 시작하고 대화 중에 Anthropic으로 전환
prx chat --provider openai
# 채팅 중: /provider anthropic
# 채팅 중: /model claude-sonnet-4-20250514
```

### 관련 문서

- [prx agent](#agent) -- 비대화형 단일 턴 모드
- [프로바이더 개요](/ko/prx/providers/) -- 지원되는 LLM 프로바이더
- [메모리 개요](/ko/prx/memory/) -- 대화에서 메모리가 작동하는 방식
- [도구 개요](/ko/prx/tools/) -- 채팅 중 사용 가능한 도구

---

## prx daemon {#daemon}

전체 PRX 런타임을 시작합니다. 데몬 프로세스는 HTTP/WebSocket 게이트웨이, 메시징 채널 연결, 크론 스케줄러, 자기 진화 엔진 등 모든 장기 실행 하위 시스템을 관리합니다.

### 사용법

```bash
prx daemon [OPTIONS]
```

### 옵션

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--config` | `-c` | `~/.config/prx/config.toml` | 설정 파일 경로 |
| `--port` | `-p` | `3120` | 게이트웨이 수신 포트 |
| `--host` | `-H` | `127.0.0.1` | 게이트웨이 바인드 주소 |
| `--log-level` | `-l` | `info` | 로그 상세도: `trace`, `debug`, `info`, `warn`, `error` |
| `--no-evolution` | | `false` | 자기 진화 엔진 비활성화 |
| `--no-cron` | | `false` | 크론 스케줄러 비활성화 |
| `--no-gateway` | | `false` | HTTP/WS 게이트웨이 비활성화 |
| `--pid-file` | | | 지정된 파일에 PID 기록 |

### 데몬이 시작하는 항목

실행 시 `prx daemon`은 다음 하위 시스템을 순서대로 초기화합니다:

1. **설정 로더** -- 설정 파일을 읽고 유효성을 검사합니다
2. **메모리 백엔드** -- 구성된 메모리 저장소(markdown, SQLite 또는 PostgreSQL)에 연결합니다
3. **게이트웨이 서버** -- 구성된 호스트와 포트에서 HTTP/WebSocket 서버를 시작합니다
4. **채널 관리자** -- 활성화된 모든 메시징 채널(Telegram, Discord, Slack 등)을 연결합니다
5. **크론 스케줄러** -- 스케줄된 작업을 로드하고 활성화합니다
6. **자기 진화 엔진** -- L1/L2/L3 진화 파이프라인을 시작합니다 (활성화된 경우)

### 예시

```bash
# 기본 설정으로 시작
prx daemon

# 모든 인터페이스에서 포트 8080으로 바인드
prx daemon --host 0.0.0.0 --port 8080

# 디버그 로깅으로 시작
prx daemon --log-level debug

# 진화 없이 시작 (디버깅에 유용)
prx daemon --no-evolution

# 사용자 지정 설정 파일 사용
prx daemon --config /etc/prx/production.toml
```

### 시그널

데몬은 런타임 제어를 위한 Unix 시그널에 응답합니다:

| 시그널 | 동작 |
|--------|------|
| `SIGHUP` | 재시작 없이 설정 파일을 다시 로드합니다. 채널과 크론 작업이 새 설정에 맞게 조정됩니다. |
| `SIGTERM` | 정상 종료. 진행 중인 요청을 완료하고, 채널을 깔끔하게 연결 해제하며, 대기 중인 메모리 쓰기를 플러시합니다. |
| `SIGINT` | `SIGTERM`과 동일합니다 (Ctrl+C). |

```bash
# 재시작 없이 설정 다시 로드
kill -HUP $(cat /var/run/prx.pid)

# 정상 종료
kill -TERM $(cat /var/run/prx.pid)
```

### systemd 서비스로 실행

프로덕션에서 데몬을 실행하는 권장 방법은 systemd를 사용하는 것입니다. [`prx service install`](#service)을 사용하여 유닛 파일을 자동으로 생성하고 설치하거나 수동으로 생성할 수 있습니다:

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

# Hardening
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/var/lib/prx /var/log/prx

[Install]
WantedBy=multi-user.target
```

```bash
# 서비스 설치 및 시작
prx service install
prx service start

# 또는 수동으로
sudo systemctl enable --now prx
```

### 로깅

데몬은 기본적으로 stderr에 로그를 출력합니다. systemd 환경에서는 로그가 journal에 의해 캡처됩니다:

```bash
# 데몬 로그 실시간 추적
journalctl -u prx -f

# 최근 1시간의 로그 표시
journalctl -u prx --since "1 hour ago"
```

로그 수집기와의 통합을 위해 설정 파일에 `log_format = "json"`을 추가하여 구조화된 JSON 로깅을 설정합니다.

### 상태 점검

데몬이 실행 중일 때 [`prx doctor`](#doctor)를 사용하거나 게이트웨이 상태 엔드포인트를 조회합니다:

```bash
# CLI 진단
prx doctor

# HTTP 상태 엔드포인트
curl http://127.0.0.1:3120/health
```

### 관련 문서

- [prx gateway](#gateway) -- 채널이나 크론 없는 독립형 게이트웨이
- [prx service](#service) -- systemd/OpenRC 서비스 관리
- [prx doctor](#doctor) -- 데몬 진단
- [설정 개요](/ko/prx/config/) -- 설정 파일 레퍼런스
- [자기 진화 개요](/ko/prx/self-evolution/) -- 진화 엔진 상세 정보

---

## prx gateway {#gateway}

독립형 프로세스로 HTTP/WebSocket 게이트웨이 서버를 시작합니다. [`prx daemon`](#daemon)과 달리 이 명령은 게이트웨이만 시작하며, 채널, 크론 스케줄러, 진화 엔진은 시작하지 않습니다.

전체 데몬 없이 PRX API를 노출하려는 배포나, 채널과 스케줄링을 별도의 프로세스로 실행하는 경우에 유용합니다.

### 사용법

```bash
prx gateway [OPTIONS]
```

### 옵션

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--config` | `-c` | `~/.config/prx/config.toml` | 설정 파일 경로 |
| `--port` | `-p` | `3120` | 수신 포트 |
| `--host` | `-H` | `127.0.0.1` | 바인드 주소 |
| `--log-level` | `-l` | `info` | 로그 상세도: `trace`, `debug`, `info`, `warn`, `error` |
| `--cors-origin` | | `*` | 허용된 CORS 출처 (쉼표 구분) |
| `--tls-cert` | | | TLS 인증서 파일 경로 |
| `--tls-key` | | | TLS 개인 키 파일 경로 |

### 엔드포인트

게이트웨이는 다음 엔드포인트 그룹을 노출합니다:

| 경로 | 메서드 | 설명 |
|------|--------|------|
| `/health` | GET | 상태 점검 (`200 OK` 반환) |
| `/api/v1/chat` | POST | 채팅 메시지 전송 |
| `/api/v1/chat/stream` | POST | 채팅 메시지 전송 (스트리밍 SSE) |
| `/api/v1/sessions` | GET, POST | 세션 관리 |
| `/api/v1/sessions/:id` | GET, DELETE | 개별 세션 작업 |
| `/api/v1/tools` | GET | 사용 가능한 도구 목록 |
| `/api/v1/memory` | GET, POST | 메모리 작업 |
| `/ws` | WS | 실시간 통신을 위한 WebSocket 엔드포인트 |
| `/webhooks/:channel` | POST | 채널용 수신 웹훅 수신기 |

전체 API 문서는 [게이트웨이 HTTP API](/ko/prx/gateway/#http-api)와 [게이트웨이 WebSocket](/ko/prx/gateway/#websocket)을 참조하세요.

### 예시

```bash
# 기본 포트에서 시작
prx gateway

# 모든 인터페이스에서 포트 8080으로 바인드
prx gateway --host 0.0.0.0 --port 8080

# TLS 사용
prx gateway --tls-cert /etc/prx/cert.pem --tls-key /etc/prx/key.pem

# CORS 제한
prx gateway --cors-origin "https://app.example.com,https://admin.example.com"

# 디버그 로깅
prx gateway --log-level debug
```

### 리버스 프록시 뒤에서 운영

프로덕션에서는 TLS 종료와 로드 밸런싱을 위해 게이트웨이를 리버스 프록시(Nginx, Caddy 등) 뒤에 배치합니다:

```
# Caddy 예시
api.example.com {
    reverse_proxy localhost:3120
}
```

```nginx
# Nginx 예시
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

### 시그널

| 시그널 | 동작 |
|--------|------|
| `SIGHUP` | 설정 다시 로드 |
| `SIGTERM` | 정상 종료 (진행 중인 요청 완료) |

### 관련 문서

- [prx daemon](#daemon) -- 전체 런타임 (게이트웨이 + 채널 + 크론 + 진화)
- [게이트웨이 개요](/ko/prx/gateway/) -- 게이트웨이 아키텍처
- [게이트웨이 HTTP API](/ko/prx/gateway/#http-api) -- REST API 레퍼런스
- [게이트웨이 WebSocket](/ko/prx/gateway/#websocket) -- WebSocket 프로토콜

---

## prx channel {#channel}

PRX가 연결하는 메시징 채널을 관리합니다. 채널은 메시징 플랫폼(Telegram, Discord, Slack 등)과 PRX 에이전트 런타임 사이의 브릿지입니다.

### 사용법

```bash
prx channel <SUBCOMMAND> [OPTIONS]
```

### 하위 명령어

#### `prx channel list`

구성된 모든 채널과 현재 상태를 나열합니다.

```bash
prx channel list [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--json` | `-j` | `false` | JSON으로 출력 |
| `--verbose` | `-v` | `false` | 상세 연결 정보 표시 |

**출력 예시:**

```
 Name         Type       Status      Uptime
 telegram-main  telegram   connected   3d 14h
 discord-dev    discord    connected   3d 14h
 slack-team     slack      error       --
 cli            cli        stopped     --
```

#### `prx channel add`

대화형으로 또는 플래그를 사용하여 새 채널 구성을 추가합니다.

```bash
prx channel add [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--type` | `-t` | | 채널 유형 (예: `telegram`, `discord`, `slack`) |
| `--name` | `-n` | 자동 생성 | 채널의 표시 이름 |
| `--token` | | | 봇 토큰 또는 API 키 |
| `--enabled` | | `true` | 채널 즉시 활성화 |
| `--interactive` | `-i` | `true` | 대화형 마법사 사용 |

```bash
# 대화형 모드 (안내 프롬프트)
prx channel add

# 플래그를 사용한 비대화형 모드
prx channel add --type telegram --name my-bot --token "123456:ABC-DEF"
```

#### `prx channel remove`

채널 구성을 제거합니다.

```bash
prx channel remove <NAME> [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--force` | `-f` | `false` | 확인 프롬프트 건너뛰기 |

```bash
prx channel remove slack-team
prx channel remove slack-team --force
```

#### `prx channel start`

데몬을 재시작하지 않고 특정 채널을 시작(또는 재시작)합니다.

```bash
prx channel start <NAME>
```

```bash
# 오류가 발생한 채널 재시작
prx channel start slack-team
```

이 명령은 실행 중인 데몬에 제어 메시지를 보냅니다. 이 명령이 작동하려면 데몬이 실행 중이어야 합니다.

#### `prx channel doctor`

채널 연결에 대한 진단을 실행합니다. 토큰 유효성, 네트워크 연결, 웹훅 URL, 권한을 확인합니다.

```bash
prx channel doctor [NAME]
```

`NAME`을 생략하면 모든 채널이 확인됩니다.

```bash
# 모든 채널 확인
prx channel doctor

# 특정 채널 확인
prx channel doctor telegram-main
```

**출력 예시:**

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

### 예시

```bash
# 전체 워크플로: 추가, 확인, 시작
prx channel add --type discord --name dev-server --token "MTIz..."
prx channel doctor dev-server
prx channel start dev-server

# 스크립팅을 위해 채널을 JSON으로 나열
prx channel list --json | jq '.[] | select(.status == "error")'
```

### 관련 문서

- [채널 개요](/ko/prx/channels/) -- 채널에 대한 상세 문서
- [prx daemon](#daemon) -- 채널 연결을 실행하는 데몬
- [prx doctor](#doctor) -- 채널을 포함한 전체 시스템 진단

---

## prx cron {#cron}

PRX 크론 스케줄러에서 실행되는 스케줄된 작업을 관리합니다. 크론 작업은 정의된 스케줄에 따라 LLM 프롬프트, 셸 명령 또는 도구 호출을 실행할 수 있습니다.

### 사용법

```bash
prx cron <SUBCOMMAND> [OPTIONS]
```

### 하위 명령어

#### `prx cron list`

구성된 모든 크론 작업과 상태를 나열합니다.

```bash
prx cron list [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--json` | `-j` | `false` | JSON으로 출력 |
| `--verbose` | `-v` | `false` | 스케줄 표현식을 포함한 전체 작업 세부 정보 표시 |

**출력 예시:**

```
 ID   Name               Schedule       Status    Last Run           Next Run
 1    daily-summary      0 9 * * *      active    2026-03-20 09:00   2026-03-21 09:00
 2    backup-memory      0 */6 * * *    active    2026-03-21 06:00   2026-03-21 12:00
 3    weekly-report      0 10 * * 1     paused    2026-03-17 10:00   --
```

#### `prx cron add`

새 크론 작업을 추가합니다.

```bash
prx cron add [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--name` | `-n` | 필수 | 작업 이름 |
| `--schedule` | `-s` | 필수 | 크론 표현식 (5 또는 6 필드) |
| `--prompt` | `-p` | | 실행할 LLM 프롬프트 |
| `--command` | `-c` | | 실행할 셸 명령 |
| `--channel` | | | 출력을 전송할 채널 |
| `--provider` | `-P` | 설정 기본값 | 프롬프트 작업용 LLM 프로바이더 |
| `--model` | `-m` | 프로바이더 기본값 | 프롬프트 작업용 모델 |
| `--enabled` | | `true` | 작업 즉시 활성화 |

`--prompt` 또는 `--command` 중 하나를 반드시 제공해야 합니다.

```bash
# 일일 요약 스케줄
prx cron add \
  --name "daily-summary" \
  --schedule "0 9 * * *" \
  --prompt "Summarize the most important news today" \
  --channel telegram-main

# 백업 명령 스케줄
prx cron add \
  --name "backup-memory" \
  --schedule "0 */6 * * *" \
  --command "prx memory export --format json > /backup/memory-$(date +%Y%m%d%H%M).json"

# 매주 월요일 오전 10시 보고서
prx cron add \
  --name "weekly-report" \
  --schedule "0 10 * * 1" \
  --prompt "Generate a weekly activity report from memory" \
  --channel slack-team
```

#### `prx cron remove`

ID 또는 이름으로 크론 작업을 제거합니다.

```bash
prx cron remove <ID|NAME> [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--force` | `-f` | `false` | 확인 프롬프트 건너뛰기 |

```bash
prx cron remove daily-summary
prx cron remove 1 --force
```

#### `prx cron pause`

크론 작업을 일시 중지합니다. 작업은 구성된 상태로 유지되지만 재개할 때까지 실행되지 않습니다.

```bash
prx cron pause <ID|NAME>
```

```bash
prx cron pause weekly-report
```

#### `prx cron resume`

일시 중지된 크론 작업을 재개합니다.

```bash
prx cron resume <ID|NAME>
```

```bash
prx cron resume weekly-report
```

### 크론 표현식 형식

PRX는 표준 5필드 크론 표현식을 사용합니다:

```
 ┌───────── 분 (0-59)
 │ ┌───────── 시 (0-23)
 │ │ ┌───────── 일 (1-31)
 │ │ │ ┌───────── 월 (1-12)
 │ │ │ │ ┌───────── 요일 (0-7, 0과 7 = 일요일)
 │ │ │ │ │
 * * * * *
```

일반적인 예시:

| 표현식 | 설명 |
|--------|------|
| `0 9 * * *` | 매일 오전 9시 |
| `*/15 * * * *` | 매 15분마다 |
| `0 */6 * * *` | 매 6시간마다 |
| `0 10 * * 1` | 매주 월요일 오전 10시 |
| `0 0 1 * *` | 매월 1일 자정 |

### 관련 문서

- [스케줄링 개요](/ko/prx/cron/) -- 크론 아키텍처 및 하트비트
- [크론 작업](/ko/prx/cron/#tasks) -- 작업 유형 및 실행 세부 사항
- [prx daemon](#daemon) -- 크론 스케줄러를 실행하는 데몬

---

## prx evolution {#evolution}

자기 진화 엔진을 검사하고 제어합니다. PRX는 세 가지 수준의 자율 진화를 지원합니다: L1(메모리), L2(프롬프트), L3(전략). 이 명령으로 진화 상태를 확인하고, 기록을 검토하고, 설정을 업데이트하고, 수동 진화 사이클을 트리거할 수 있습니다.

### 사용법

```bash
prx evolution <SUBCOMMAND> [OPTIONS]
```

### 하위 명령어

#### `prx evolution status`

진화 엔진의 현재 상태를 표시합니다.

```bash
prx evolution status [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--json` | `-j` | `false` | JSON으로 출력 |

**출력 예시:**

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

진화 기록 로그를 표시합니다.

```bash
prx evolution history [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--limit` | `-n` | `20` | 표시할 항목 수 |
| `--level` | `-l` | 전체 | 수준별 필터: `l1`, `l2`, `l3` |
| `--json` | `-j` | `false` | JSON으로 출력 |

```bash
# 최근 L2 진화 10개 표시
prx evolution history --limit 10 --level l2
```

**출력 예시:**

```
 Time                Level  Action                          Status
 2026-03-21 08:00    L1     memory consolidation            success
 2026-03-20 20:00    L1     memory consolidation            success
 2026-03-20 09:00    L2     prompt refinement (system)      success
 2026-03-19 14:22    L2     prompt refinement (tool-use)    rolled back
```

#### `prx evolution config`

진화 설정을 확인하거나 업데이트합니다.

```bash
prx evolution config [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--set` | | | 설정 값 설정 (예: `--set l1.enabled=true`) |
| `--json` | `-j` | `false` | JSON으로 출력 |

```bash
# 현재 설정 확인
prx evolution config

# L3 전략 진화 활성화
prx evolution config --set l3.enabled=true

# L1 간격을 2시간으로 설정
prx evolution config --set l1.interval=7200
```

#### `prx evolution trigger`

수동으로 진화 사이클을 트리거합니다.

```bash
prx evolution trigger [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--level` | `-l` | `l1` | 트리거할 진화 수준: `l1`, `l2`, `l3` |
| `--dry-run` | | `false` | 변경 사항을 적용하지 않고 진화 미리보기 |

```bash
# L1 메모리 진화 트리거
prx evolution trigger --level l1

# L2 프롬프트 진화 미리보기
prx evolution trigger --level l2 --dry-run
```

### 진화 수준

| 수준 | 대상 | 설명 |
|------|------|------|
| **L1** | 메모리 | 메모리 항목을 통합, 중복 제거, 정리합니다 |
| **L2** | 프롬프트 | 상호작용 패턴을 기반으로 시스템 프롬프트와 도구 사용 지침을 개선합니다 |
| **L3** | 전략 | 고수준 행동 전략을 적응시킵니다 (명시적 옵트인 필요) |

모든 진화 변경 사항은 되돌릴 수 있습니다. 엔진은 롤백 기록을 유지하며 성능 저하를 유발하는 변경 사항은 자동으로 되돌립니다.

### 관련 문서

- [자기 진화 개요](/ko/prx/self-evolution/) -- 아키텍처 및 개념
- [L1: 메모리 진화](/ko/prx/self-evolution/#l1-memory) -- 메모리 통합 세부 사항
- [L2: 프롬프트 진화](/ko/prx/self-evolution/#l2-prompt) -- 프롬프트 개선 파이프라인
- [L3: 전략 진화](/ko/prx/self-evolution/#l3-strategy) -- 전략 적응
- [진화 안전성](/ko/prx/self-evolution/pipeline#safety) -- 롤백 및 안전 메커니즘

---

## prx auth {#auth}

OAuth 인증 프로필을 관리합니다. PRX는 OAuth2를 지원하는 프로바이더 및 서비스(GitHub Copilot, Google Gemini 등)에 OAuth2 플로우를 사용합니다. 인증 프로필은 PRX 시크릿 스토어에 토큰을 안전하게 저장합니다.

### 사용법

```bash
prx auth <SUBCOMMAND> [OPTIONS]
```

### 하위 명령어

#### `prx auth login`

프로바이더 또는 서비스에 인증합니다.

```bash
prx auth login [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--provider` | `-P` | | 인증할 프로바이더 (예: `github-copilot`, `google-gemini`) |
| `--profile` | | `default` | 여러 계정을 위한 이름 지정 프로필 |
| `--browser` | | `true` | OAuth 플로우를 위해 브라우저 열기 |
| `--device-code` | | `false` | 디바이스 코드 플로우 사용 (헤드리스 환경용) |

```bash
# GitHub Copilot에 로그인
prx auth login --provider github-copilot

# 디바이스 코드 플로우 (브라우저 없음)
prx auth login --provider github-copilot --device-code

# 이름 지정 프로필로 로그인
prx auth login --provider google-gemini --profile work
```

로그인 플로우:

1. PRX가 프로바이더의 OAuth 동의 페이지를 위해 브라우저를 열거나(또는 디바이스 코드를 표시)
2. 브라우저에서 PRX를 승인합니다
3. PRX가 액세스 토큰과 리프레시 토큰을 수신하고 안전하게 저장합니다
4. 이후 API 호출에 토큰이 자동으로 사용됩니다

#### `prx auth refresh`

만료된 액세스 토큰을 수동으로 갱신합니다.

```bash
prx auth refresh [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--provider` | `-P` | 전체 | 갱신할 프로바이더 (생략 시 모두 갱신) |
| `--profile` | | `default` | 갱신할 이름 지정 프로필 |

```bash
# 모든 프로바이더 토큰 갱신
prx auth refresh

# 특정 프로바이더 갱신
prx auth refresh --provider github-copilot
```

::: tip
토큰 갱신은 정상 작동 중 자동으로 수행됩니다. 인증 문제를 해결할 때만 이 명령을 사용하세요.
:::

#### `prx auth logout`

프로바이더에 대해 저장된 자격 증명을 제거합니다.

```bash
prx auth logout [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--provider` | `-P` | | 로그아웃할 프로바이더 (필수) |
| `--profile` | | `default` | 로그아웃할 이름 지정 프로필 |
| `--all` | | `false` | 모든 프로바이더 및 프로필에서 로그아웃 |

```bash
# GitHub Copilot에서 로그아웃
prx auth logout --provider github-copilot

# 모든 곳에서 로그아웃
prx auth logout --all
```

### 인증 프로필

프로필을 사용하면 동일한 프로바이더에 대해 여러 계정을 사용할 수 있습니다. 업무용과 개인용 계정이 분리되어 있을 때 유용합니다.

```bash
# 두 개의 Google 계정으로 로그인
prx auth login --provider google-gemini --profile personal
prx auth login --provider google-gemini --profile work

# 채팅에서 특정 프로필 사용
prx chat --provider google-gemini  # "default" 프로필 사용
```

설정 파일에서 프로바이더별 활성 프로필을 설정합니다:

```toml
[providers.google-gemini]
auth_profile = "work"
```

### 토큰 저장소

토큰은 ChaCha20-Poly1305 암호화를 사용하여 암호화되며 `~/.local/share/prx/secrets/`의 PRX 시크릿 스토어에 저장됩니다. 암호화 키는 머신 ID에서 파생됩니다.

### 관련 문서

- [인증 개요](/ko/prx/auth/) -- 인증 아키텍처
- [OAuth2 플로우](/ko/prx/auth/#oauth2) -- OAuth2 플로우 상세 문서
- [인증 프로필](/ko/prx/auth/#profiles) -- 프로필 관리
- [시크릿 스토어](/ko/prx/security/#secrets) -- 토큰이 안전하게 저장되는 방식

---

## prx config {#config}

TOML을 직접 편집하지 않고 PRX 설정 파일을 읽고, 쓰고, 유효성을 검사하고, 변환합니다.

### 사용법

```bash
prx config <SUBCOMMAND> [OPTIONS]
```

### 하위 명령어

#### `prx config get`

점 표기법 키 경로로 설정 값을 읽습니다.

```bash
prx config get <KEY> [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--config` | `-c` | `~/.config/prx/config.toml` | 설정 파일 경로 |
| `--json` | `-j` | `false` | JSON으로 값 출력 |

```bash
# 기본 프로바이더 가져오기
prx config get providers.default

# 게이트웨이 포트 가져오기
prx config get gateway.port

# 전체 섹션을 JSON으로 가져오기
prx config get providers --json
```

#### `prx config set`

설정 값을 설정합니다.

```bash
prx config set <KEY> <VALUE> [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--config` | `-c` | `~/.config/prx/config.toml` | 설정 파일 경로 |

```bash
# 기본 프로바이더 변경
prx config set providers.default "anthropic"

# 게이트웨이 포트 변경
prx config set gateway.port 8080

# 불리언 설정
prx config set evolution.l1.enabled true

# 중첩 값 설정
prx config set providers.anthropic.default_model "claude-sonnet-4-20250514"
```

#### `prx config schema`

전체 설정 JSON 스키마를 출력합니다. 에디터 자동 완성 및 유효성 검사에 유용합니다.

```bash
prx config schema [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--output` | `-o` | stdout | 파일에 스키마 작성 |
| `--format` | | `json` | 출력 형식: `json` 또는 `yaml` |

```bash
# stdout에 스키마 출력
prx config schema

# 에디터 통합을 위해 스키마 저장
prx config schema --output ~/.config/prx/schema.json
```

#### `prx config split`

단일 설정 파일을 섹션별 파일로 분할합니다. 프로바이더, 채널, 크론 등에 대해 별도의 파일이 있는 설정 디렉터리를 생성합니다.

```bash
prx config split [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--config` | `-c` | `~/.config/prx/config.toml` | 소스 설정 파일 |
| `--output-dir` | `-o` | `~/.config/prx/config.d/` | 출력 디렉터리 |

```bash
prx config split

# 결과:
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

분할된 설정 디렉터리를 다시 단일 파일로 병합합니다.

```bash
prx config merge [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--input-dir` | `-i` | `~/.config/prx/config.d/` | 소스 디렉터리 |
| `--output` | `-o` | `~/.config/prx/config.toml` | 출력 파일 |
| `--force` | `-f` | `false` | 기존 출력 파일 덮어쓰기 |

```bash
prx config merge --output /etc/prx/config.toml --force
```

### 예시

```bash
# 빠른 설정 검사
prx config get .  # 전체 설정 출력

# 프로바이더 키 업데이트
prx config set providers.anthropic.api_key "sk-ant-..."

# VS Code용 스키마 생성
prx config schema --output ~/.config/prx/schema.json
# 그런 다음 VS Code settings.json에서:
# "json.schemas": [{"fileMatch": ["**/prx/config.toml"], "url": "./schema.json"}]

# 버전 관리를 위한 백업 및 분할
cp ~/.config/prx/config.toml ~/.config/prx/config.toml.bak
prx config split
cd ~/.config/prx/config.d && git init && git add . && git commit -m "initial config"
```

### 관련 문서

- [설정 개요](/ko/prx/config/) -- 설정 파일 형식 및 구조
- [전체 레퍼런스](/ko/prx/config/reference) -- 모든 설정 옵션
- [핫 리로드](/ko/prx/config/#hot-reload) -- 런타임 설정 다시 로드
- [환경 변수](/ko/prx/config/#environment) -- 환경 변수 재정의

---

## prx doctor {#doctor}

PRX 설치에 대한 종합 진단을 실행합니다. 설정 유효성, 데몬 연결, 채널 상태, 프로바이더 API 접근, 모델 가용성을 확인합니다.

### 사용법

```bash
prx doctor [SUBCOMMAND] [OPTIONS]
```

### 옵션

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--config` | `-c` | `~/.config/prx/config.toml` | 설정 파일 경로 |
| `--json` | `-j` | `false` | JSON으로 출력 |
| `--verbose` | `-v` | `false` | 상세 점검 출력 표시 |
| `--fix` | | `false` | 일반적인 문제 자동 수정 시도 |

### 하위 명령어

#### `prx doctor` (하위 명령어 없음)

모든 진단 점검을 실행합니다.

```bash
prx doctor
```

**출력 예시:**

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

모든 구성된 프로바이더에서 모델 가용성을 확인합니다.

```bash
prx doctor models [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--provider` | `-P` | 전체 | 특정 프로바이더만 확인 |

```bash
# 모든 프로바이더 모델 확인
prx doctor models

# Ollama 모델만 확인
prx doctor models --provider ollama
```

**출력 예시:**

```
 Provider     Model                        Status    Latency
 anthropic    claude-sonnet-4-20250514              OK        245ms
 anthropic    claude-haiku-4-20250514               OK        189ms
 ollama       llama3                       OK        12ms
 ollama       codellama                    OK        15ms
 openai       gpt-4o                       SKIP (no key)
```

### 진단 점검 항목

doctor가 실행하는 점검 항목:

| 범주 | 점검 | 설명 |
|------|------|------|
| 설정 | 파일 존재 여부 | 예상 경로에 설정 파일이 있는지 확인 |
| 설정 | 유효한 구문 | TOML이 오류 없이 파싱되는지 확인 |
| 설정 | 스키마 유효 | 모든 값이 예상 유형 및 범위와 일치하는지 확인 |
| 데몬 | 프로세스 실행 중 | 데몬 PID가 활성 상태인지 확인 |
| 데몬 | 게이트웨이 접근 가능 | HTTP 상태 엔드포인트가 응답하는지 확인 |
| 프로바이더 | API 키 설정 | 필수 API 키가 구성되어 있는지 확인 |
| 프로바이더 | API 접근 가능 | 프로바이더 API가 테스트 요청에 응답하는지 확인 |
| 채널 | 토큰 유효 | 채널 봇 토큰이 수락되는지 확인 |
| 채널 | 연결됨 | 채널이 활성 연결 상태인지 확인 |
| 메모리 | 백엔드 사용 가능 | 메모리 저장소에 접근 가능한지 확인 |
| 진화 | 엔진 실행 중 | 진화 엔진이 활성 상태인지 확인 |

### 자동 수정

`--fix` 플래그는 일반적인 문제를 자동으로 해결하려고 시도합니다:

- 누락된 데이터 디렉터리 생성
- 만료된 OAuth 토큰 갱신
- 연결 해제된 채널 재시작
- 잘못된 캐시 항목 제거

```bash
prx doctor --fix
```

### 관련 문서

- [prx daemon](#daemon) -- 데몬이 실행 중이 아닌 경우 시작
- [prx channel doctor](#channel) -- 상세 채널 진단
- [문제 해결](/ko/prx/troubleshooting/) -- 자주 발생하는 오류 및 해결 방법
- [진단 가이드](/ko/prx/troubleshooting/#diagnostics) -- 심층 진단

---

## prx service {#service}

PRX를 시스템 서비스로 설치, 시작, 중지하고 상태를 확인합니다. systemd(대부분의 Linux 배포판)와 OpenRC(Alpine, Gentoo)를 모두 지원합니다.

### 사용법

```bash
prx service <SUBCOMMAND> [OPTIONS]
```

### 하위 명령어

#### `prx service install`

현재 init 시스템에 맞는 서비스 유닛 파일을 생성하고 설치합니다.

```bash
prx service install [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--config` | `-c` | `~/.config/prx/config.toml` | 서비스용 설정 파일 경로 |
| `--user` | `-u` | 현재 사용자 | 서비스를 실행할 사용자 |
| `--group` | `-g` | 현재 그룹 | 서비스를 실행할 그룹 |
| `--bin-path` | | 자동 감지 | `prx` 바이너리 경로 |
| `--enable` | | `false` | 부팅 시 서비스 자동 시작 활성화 |
| `--user-service` | | `false` | 사용자 수준 systemd 서비스로 설치 (sudo 불필요) |

```bash
# 시스템 서비스로 설치 (sudo 필요)
sudo prx service install --user prx --group prx --enable

# 사용자 서비스로 설치 (sudo 불필요)
prx service install --user-service --enable

# 사용자 지정 설정 경로로 설치
sudo prx service install --config /etc/prx/config.toml --user prx
```

install 명령이 수행하는 작업:

1. init 시스템 감지 (systemd 또는 OpenRC)
2. 적절한 서비스 파일 생성
3. 올바른 위치에 설치 (`/etc/systemd/system/prx.service` 또는 `/etc/init.d/prx`)
4. 선택적으로 부팅 시 서비스 활성화

#### `prx service start`

PRX 서비스를 시작합니다.

```bash
prx service start
```

```bash
# 시스템 서비스
sudo prx service start

# 사용자 서비스
prx service start
```

#### `prx service stop`

PRX 서비스를 정상 종료합니다.

```bash
prx service stop
```

```bash
sudo prx service stop
```

#### `prx service status`

현재 서비스 상태를 표시합니다.

```bash
prx service status [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--json` | `-j` | `false` | JSON으로 출력 |

**출력 예시:**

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

### 생성되는 유닛 파일

#### systemd

생성되는 systemd 유닛 파일에는 프로덕션 보안 강화 지시문이 포함됩니다:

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

### 사용자 수준 서비스

단일 사용자 배포의 경우 systemd 사용자 서비스로 설치합니다. root 권한이 필요하지 않습니다:

```bash
prx service install --user-service --enable

# systemctl --user로 관리
systemctl --user status prx
systemctl --user restart prx
journalctl --user -u prx -f
```

### 관련 문서

- [prx daemon](#daemon) -- 데몬 설정 및 시그널
- [prx doctor](#doctor) -- 서비스 상태 확인
- [설정 개요](/ko/prx/config/) -- 설정 파일 레퍼런스

---

## prx skills {#skills}

스킬을 관리합니다 -- PRX 에이전트가 할 수 있는 것을 확장하는 모듈식 기능 패키지입니다. 스킬은 프롬프트, 도구 구성, WASM 플러그인을 설치 가능한 단위로 번들링합니다.

### 사용법

```bash
prx skills <SUBCOMMAND> [OPTIONS]
```

### 하위 명령어

#### `prx skills list`

설치된 스킬과 레지스트리에서 사용 가능한 스킬을 나열합니다.

```bash
prx skills list [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--installed` | | `false` | 설치된 스킬만 표시 |
| `--available` | | `false` | 사용 가능한(아직 설치되지 않은) 스킬만 표시 |
| `--json` | `-j` | `false` | JSON으로 출력 |

**출력 예시:**

```
 Name              Version   Status      Description
 code-review       1.2.0     installed   Automated code review with context
 web-research      1.0.3     installed   Deep web research with source citing
 image-gen         0.9.1     available   Image generation via DALL-E / Stable Diffusion
 data-analysis     1.1.0     available   CSV/JSON data analysis and visualization
 git-workflow      1.0.0     installed   Git branch management and PR creation
```

#### `prx skills install`

레지스트리 또는 로컬 경로에서 스킬을 설치합니다.

```bash
prx skills install <NAME|PATH> [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--version` | `-v` | 최신 | 설치할 특정 버전 |
| `--force` | `-f` | `false` | 이미 설치되어 있어도 재설치 |

```bash
# 레지스트리에서 설치
prx skills install code-review

# 특정 버전 설치
prx skills install web-research --version 1.0.2

# 로컬 경로에서 설치
prx skills install ./my-custom-skill/

# 강제 재설치
prx skills install code-review --force
```

#### `prx skills remove`

스킬을 제거합니다.

```bash
prx skills remove <NAME> [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|--------|------|--------|------|
| `--force` | `-f` | `false` | 확인 프롬프트 건너뛰기 |

```bash
prx skills remove image-gen
prx skills remove image-gen --force
```

### 스킬 구조

스킬 패키지의 구성:

```
my-skill/
  skill.toml          # 스킬 메타데이터 및 구성
  system_prompt.md    # 추가 시스템 프롬프트 지침
  tools.toml          # 도구 정의 및 권한
  plugin.wasm         # 선택적 WASM 플러그인 바이너리
```

`skill.toml` 매니페스트:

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

### 스킬 디렉터리

설치된 스킬은 다음 위치에 저장됩니다:

```
~/.local/share/prx/skills/
  code-review/
  web-research/
  git-workflow/
```

### 관련 문서

- [플러그인 개요](/ko/prx/plugins/) -- WASM 플러그인 시스템
- [도구 개요](/ko/prx/tools/) -- 내장 도구
- [개발자 가이드](/ko/prx/plugins/developer-guide) -- 사용자 지정 플러그인 빌드
