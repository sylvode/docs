---
title: 分发概述
description: Dist 如何跨 iOS、Android、macOS、Windows 和 Linux 平台将应用分发给终端用户。
---
# 分发概述

Dist 为所有平台提供统一的分发体验。每个产品获得一个公开下载页面，自动检测访问者的平台并显示对应的下载按钮。

## 分发流程

```mermaid
sequenceDiagram
    participant User as 终端用户
    participant Page as 产品页面
    participant Dist as Dist 服务器
    participant Storage as 文件存储

    User->>Page: 访问 /products/:slug
    Page->>Page: 检测平台 (iOS/Android/桌面端)
    Page->>User: 显示对应平台的下载按钮

    alt iOS
        User->>Dist: 点击安装
        Dist->>User: itms-services:// 重定向
        User->>Dist: GET /ios/:id/manifest.plist
        Dist->>User: 返回 manifest XML
        User->>Storage: 下载 IPA
    else Android
        User->>Dist: 点击下载
        Dist->>Storage: GET /d/:releaseID
        Storage->>User: 下载 APK
    else 桌面端
        User->>Dist: 点击下载
        Dist->>Storage: GET /d/:releaseID
        Storage->>User: 下载二进制文件
    end
```

## 产品下载页面

每个已发布的产品都有一个公开页面 `/products/:slug`。页面包含：

- **应用图标和名称** -- 来自产品配置
- **平台检测** -- 通过浏览器 User-Agent 优先显示对应平台的下载按钮
- **二维码** -- 自动生成，便于移动端扫描
- **发布历史** -- 所选变体的所有发布，最新的在前
- **更新日志** -- 每个发布的说明内联显示
- **多变体** -- 如果产品有多个平台的变体，用户可以切换

## 各平台分发方式

| 平台 | 方式 | 详情 |
|------|------|------|
| iOS | OTA via `itms-services://` | Manifest plist + 直接 IPA 下载。需要 HTTPS。 |
| Android | 直接 APK 下载 | 浏览器下载 APK，用户需开启"允许未知来源安装"。 |
| macOS | 直接下载 | DMG、PKG 或 ZIP 文件通过浏览器下载。 |
| Windows | 直接下载 | EXE、MSI 或 ZIP 文件通过浏览器下载。 |
| Linux | 直接下载 | DEB、RPM、AppImage 或 tar.gz 文件通过浏览器下载。 |

## 直接下载链接

每个发布都有一个直接下载 URL：

```
https://your-domain.com/d/:releaseID
```

此 URL：
- 返回带有正确 `Content-Type` 和 `Content-Disposition` 头的二进制文件
- 支持 HTTP Range 请求实现断点续传
- 递增下载计数器
- 兼容任何 HTTP 客户端（curl、wget、浏览器）

## 事件追踪

Dist 追踪三类事件：

| 事件 | 触发条件 | 追踪数据 |
|------|----------|----------|
| `visit` | 用户打开产品页面 | IP、User-Agent、变体 |
| `click` | 用户点击下载按钮 | IP、User-Agent、发布 ID |
| `download` | 文件实际被下载 | IP、User-Agent、发布 ID |

事件可在管理后台查看或导出为 CSV：

```bash
curl -o events.csv http://localhost:8000/admin/exports/events.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## HTTPS 要求

::: warning iOS 需要 HTTPS
iOS 通过 `itms-services://` 的 OTA 安装要求服务器使用带有效 TLS 证书的 HTTPS。本地测试可使用 `ngrok` 或 `mkcert` 等工具。生产环境请使用反向代理配合 Let's Encrypt。详见 [生产环境部署](/zh/dist/deployment/#production)。
:::

## 平台指南

- [iOS 分发](#ios) -- OTA 安装、manifest 生成、UDID 设备绑定
- [Android 分发](#android) -- APK 分发和安装
- [桌面端分发](#desktop) -- macOS、Windows 和 Linux 分发

---

## iOS 分发 {#ios}

Dist 提供完整的 iOS OTA（Over-The-Air）分发支持，包括 `itms-services://` manifest 生成、ad-hoc 描述文件的 UDID 设备绑定，以及可选的 Apple Developer API 集成实现自动设备注册。

### iOS OTA 工作原理

```mermaid
sequenceDiagram
    participant User as iOS 用户
    participant Safari as Safari 浏览器
    participant Dist as Dist 服务器
    participant Apple as Apple 安装服务

    User->>Safari: 打开产品页面
    Safari->>Dist: GET /products/:slug
    Dist->>Safari: 显示安装按钮
    User->>Safari: 点击"安装"
    Safari->>Apple: itms-services://?action=download-manifest&url=...
    Apple->>Dist: GET /ios/:releaseID/manifest.plist
    Dist->>Apple: 返回 manifest XML
    Apple->>Dist: GET /d/:releaseID（下载 IPA）
    Dist->>Apple: 返回 IPA 二进制文件
    Apple->>User: 在设备上安装应用
```

iOS 使用 `itms-services://` 协议从网页直接安装应用。当用户点击安装按钮时，Safari 将请求交给系统安装器，系统安装器会：

1. 从 Dist 获取 manifest plist
2. 下载 IPA 文件
3. 在设备上安装应用

::: warning 需要 HTTPS
iOS OTA 安装需要带有效 TLS 证书的 HTTPS。自签名证书无法使用。本地测试可使用 `ngrok` 创建临时 HTTPS 隧道。
:::

### Manifest 生成

Dist 自动为每个 iOS 发布生成 `manifest.plist` 文件。Manifest 服务地址：

```
GET /ios/:releaseID/manifest.plist
```

Manifest 包含：
- Bundle identifier（来自变体的标识符字段）
- Bundle version（来自发布版本）
- 下载 URL（指向 `/d/:releaseID`）
- 应用标题

`itms-services://` 安装链接为：

```
itms-services://?action=download-manifest&url=https://your-domain.com/ios/rel_xxx/manifest.plist
```

此链接自动包含在上传 API 返回中，并显示在产品页面上。

### UDID 设备绑定

对于 ad-hoc 分发，iOS 设备必须注册在应用的描述文件中。Dist 提供 UDID 绑定流程来收集用户的设备标识符。

#### UDID 绑定流程

```mermaid
sequenceDiagram
    participant User as iOS 用户
    participant Safari as Safari
    participant Dist as Dist 服务器
    participant Settings as iOS 设置

    User->>Safari: 访问产品页面
    Safari->>Dist: GET /udid/profile.mobileconfig?variant=var_xxx
    Dist->>Safari: 返回移动配置描述文件
    Safari->>Settings: 跳转到设置
    Settings->>User: "安装描述文件"提示
    User->>Settings: 点击"安装"
    Settings->>Dist: POST /udid/callback（携带 UDID 数据）
    Dist->>Dist: 存储 UDID + 设备信息
    Dist->>Settings: 重定向到状态页面
    User->>Safari: GET /udid/status?variant=var_xxx
    Safari->>Dist: 检查绑定状态
    Dist->>User: "设备已注册"确认
```

#### UDID 端点

| 端点 | 方法 | 说明 |
|------|------|------|
| `/udid/profile.mobileconfig?variant=:variantID` | GET | 下载移动配置描述文件 |
| `/udid/callback` | POST | iOS 安装描述文件后的回调（包含 UDID） |
| `/udid/status?variant=:variantID` | GET | 检查当前设备是否已绑定 |

#### 安全机制

UDID 绑定流程使用一次性随机数防止重放攻击：
- 每次下载描述文件生成唯一随机数
- 随机数嵌入回调 URL
- 使用后随机数不可复用
- 随机数在可配置超时后过期

### Apple Developer API 集成

Dist 可以自动将设备注册到你的 Apple Developer 账号，省去手动在 Apple Developer Portal 添加 UDID 的步骤。

#### 设置

1. 进入 **管理后台 > 设置 > Apple Developer API**。
2. 输入 App Store Connect API 凭据：

| 字段 | 说明 |
|------|------|
| Key ID | API 密钥 ID（如 "ABC123DEF4"） |
| Issuer ID | 发行者 ID（UUID 格式） |
| Private Key | PEM 格式私钥内容 |
| Team ID | Apple Developer Team ID |

::: tip 创建 API 密钥
在 [Apple Developer Portal](https://developer.apple.com/account/resources/authkeys/list) 创建具有 "Devices" 权限的 API 密钥。下载 `.p8` 私钥文件 -- 只能下载一次。
:::

#### 注册设备

配置完成后，可以从管理后台注册设备到 Apple：

**单个设备：**

```bash
curl -X POST http://localhost:8000/admin/api/devices/DEVICE_ID/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

**批量注册：**

```bash
curl -X POST http://localhost:8000/admin/api/devices/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### 检查 Apple API 状态

```bash
curl http://localhost:8000/admin/api/apple/status \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### 列出 Apple 已注册设备

```bash
curl http://localhost:8000/admin/api/apple/devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Ad-Hoc 分发完整流程

iOS ad-hoc 分发的完整工作流：

1. **用户绑定设备** -- 访问产品页面，安装 mobileconfig 描述文件，UDID 被采集。
2. **管理员注册设备** -- 在管理后台将设备注册到 Apple（或使用批量注册）。
3. **开发者重签 IPA** -- 更新描述文件以包含新设备，重签 IPA。
4. **上传新构建** -- 将重签的 IPA 上传到 Dist。
5. **用户安装** -- 用户现在可以通过产品页面安装应用。

::: info 企业分发
如果你有 Apple 企业开发者账号，可以完全跳过 UDID 绑定。企业描述文件允许在任何设备上安装。相应设置变体并上传企业签名的 IPA 即可。
:::

### 管理 iOS 设备

在管理后台或通过 API 查看所有已绑定设备：

```bash
curl http://localhost:8000/admin/api/ios_devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

导出设备为 CSV：

```bash
curl -o devices.csv http://localhost:8000/admin/exports/ios_devices.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### 下一步

- [Android 分发](#android) -- Android APK 分发
- [上传 API](/zh/dist/api/#upload) -- 从 CI/CD 自动化 iOS 上传
- [生产环境部署](/zh/dist/deployment/#production) -- 为 iOS OTA 设置 HTTPS

---

## Android 分发 {#android}

Dist 中的 Android 分发非常简单：上传 APK 文件，用户从产品页面直接下载。Dist 自动检测 Android 设备并显示对应的下载按钮。

### 工作原理

```mermaid
sequenceDiagram
    participant User as Android 用户
    participant Browser as 移动浏览器
    participant Dist as Dist 服务器
    participant Storage as 文件存储

    User->>Browser: 打开产品页面
    Browser->>Dist: GET /products/:slug
    Dist->>Browser: 检测 Android，显示 APK 下载
    User->>Browser: 点击"下载"
    Browser->>Dist: GET /d/:releaseID
    Dist->>Storage: 提供 APK 文件
    Storage->>Browser: 下载 APK
    Browser->>User: "打开" / 安装提示
```

与 iOS 不同，Android 不需要特殊协议来安装。APK 文件通过 HTTP(S) 直接下载，用户使用系统包安装器安装。

### 设置 Android 变体

为产品创建 Android 变体：

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "android",
    "display_name": "Android",
    "identifier": "com.example.myapp",
    "arch": "universal",
    "installer_type": "apk"
  }'
```

::: tip 架构变体
如果你为每个架构单独构建 APK，可以创建多个变体：
- `Android ARM64`（arch: `arm64-v8a`）
- `Android ARM`（arch: `armeabi-v7a`）
- `Android x86_64`（arch: `x86_64`）

如果你发布通用 APK 或 AAB，使用 `universal` 架构的单个变体即可。
:::

### 上传 APK 文件

#### 标准上传

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk" \
  -F "version=2.1.0" \
  -F "build=210" \
  -F "changelog=新增深色模式支持"
```

#### 智能上传

智能上传自动从 APK 文件提取元数据：

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk"
```

提取的元数据包括：
- 包名（`com.example.myapp`）
- 版本名称（`2.1.0`）
- 版本代码（`210`）
- 应用图标
- 最低 SDK 版本

### 用户安装

当用户在 Android 设备上访问产品页面时：

1. 页面自动检测 Android 平台。
2. 用户点击 **下载** 按钮。
3. 浏览器下载 APK 文件。
4. Android 提示用户安装 APK。

::: warning 未知来源
用户必须在设备设置中启用"允许安装未知来源应用"（或较新 Android 版本中的"安装未知应用"）才能从 Dist 安装 APK。这是 Android 侧载应用的标准要求。
:::

### 直接下载链接

每个发布都有一个直接下载 URL，兼容任何 HTTP 客户端：

```bash
# 通过 curl 下载
curl -LO http://localhost:8000/d/rel_xxx

# 通过 wget 下载
wget http://localhost:8000/d/rel_xxx
```

此 URL 支持 HTTP Range 请求，可在慢速连接上实现断点续传。

### 下一步

- [桌面端分发](#desktop) -- macOS、Windows 和 Linux 分发
- [发布管理](/zh/dist/products/#releases) -- 版本管理和 APK 发布管理
- [上传 API](/zh/dist/api/#upload) -- 从 CI/CD 自动化 APK 上传

---

## 桌面端分发 {#desktop}

Dist 通过直接文件下载分发桌面应用（macOS、Windows、Linux）。桌面用户访问产品页面，点击下载按钮，即可获得对应平台的安装文件。

### 支持的格式

| 平台 | 常用格式 | 说明 |
|------|----------|------|
| macOS | `.dmg`、`.pkg`、`.zip` | DMG 磁盘镜像、PKG 安装器、ZIP 应用包 |
| Windows | `.exe`、`.msi`、`.zip` | EXE 安装器、MSI Windows Installer、ZIP 便携版 |
| Linux | `.deb`、`.rpm`、`.appimage`、`.tar.gz` | DEB 适用 Debian/Ubuntu、RPM 适用 Fedora/RHEL、AppImage 通用格式 |

### 设置桌面端变体

为每个支持的平台和架构组合创建变体：

#### macOS

```bash
# Apple Silicon
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "macos",
    "display_name": "macOS (Apple Silicon)",
    "identifier": "com.example.myapp",
    "arch": "arm64",
    "installer_type": "dmg",
    "min_os": "12.0"
  }'

# Intel
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "macos",
    "display_name": "macOS (Intel)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "dmg",
    "min_os": "12.0"
  }'
```

::: tip 通用二进制
如果你构建的是 macOS 通用二进制，创建一个 `arch: "universal"` 的变体即可，无需分别创建 arm64 和 x86_64 变体。
:::

#### Windows

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "windows",
    "display_name": "Windows",
    "identifier": "com.example.myapp",
    "arch": "x64",
    "installer_type": "exe",
    "min_os": "10"
  }'
```

#### Linux

```bash
# DEB 适用 Debian/Ubuntu
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "linux",
    "display_name": "Linux (DEB)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "deb"
  }'

# AppImage（通用）
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "linux",
    "display_name": "Linux (AppImage)",
    "identifier": "com.example.myapp",
    "arch": "x86_64",
    "installer_type": "appimage"
  }'
```

### 平台检测

Dist 的产品页面通过 User-Agent 检测访问者的操作系统，并高亮匹配的下载按钮。桌面用户会看到自己平台的变体在最上方，其他平台在下方可选。

### 上传桌面端构建

上传方式与移动平台相同：

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_macos_arm64" \
  -F "app_file=@MyApp-arm64.dmg" \
  -F "version=2.0.0" \
  -F "build=200" \
  -F "changelog=原生 Apple Silicon 支持"
```

::: info 桌面端无自动检测
与 iOS IPA 和 Android APK 文件不同，桌面端二进制文件（DMG、EXE、DEB 等）不包含 Dist 可自动提取的标准化元数据。上传桌面端构建时请始终显式提供 `version` 和 `build`。
:::

### CI/CD 集成示例

一个上传所有桌面平台构建的 GitHub Actions 工作流：

```yaml
jobs:
  upload:
    strategy:
      matrix:
        include:
          - platform: macos
            variant_id: var_macos_arm64
            file: dist/MyApp-arm64.dmg
          - platform: windows
            variant_id: var_windows_x64
            file: dist/MyApp-Setup.exe
          - platform: linux
            variant_id: var_linux_x64
            file: dist/MyApp.AppImage
    steps:
      - name: 上传到 Dist
        run: |
          curl -X POST ${{ secrets.DIST_URL }}/upload \
            -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
            -F "variant_id=${{ matrix.variant_id }}" \
            -F "app_file=@${{ matrix.file }}" \
            -F "version=${{ github.ref_name }}" \
            -F "build=${{ github.run_number }}"
```

### 下一步

- [iOS 分发](#ios) -- iOS OTA 安装和 UDID 绑定
- [Android 分发](#android) -- Android APK 分发
- [上传 API](/zh/dist/api/#upload) -- 完整上传端点参考
