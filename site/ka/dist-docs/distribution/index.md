---
title: განაწილების მიმოხილვა
description: Dist-ს მეშვეობით iOS, Android, macOS, Windows და Linux პლატფორმებზე მომხმარებლებამდე აპლიკაციების მიწოდება.
---
# განაწილების მიმოხილვა

Dist ყველა პლატფორმისთვის ერთიანი განაწილების გამოცდილებას უზრუნველყოფს. ყოველ პროდუქტს საჯარო ჩამოტვირთვის გვერდი ეძლევა, რომელიც ვიზიტორის პლატფორმას ავტომატურად გამოავლენს და შესაბამის ჩამოტვირთვის ღილაკს ჩვენებს.

## განაწილების მეკანიზმი

```mermaid
sequenceDiagram
    participant User as End User
    participant Page as Product Page
    participant Dist as Dist Server
    participant Storage as File Storage

    User->>Page: Visit /products/:slug
    Page->>Page: Detect platform (iOS/Android/Desktop)
    Page->>User: Show platform-specific download button

    alt iOS
        User->>Dist: Tap Install
        Dist->>User: itms-services:// redirect
        User->>Dist: GET /ios/:id/manifest.plist
        Dist->>User: Return manifest XML
        User->>Storage: Download IPA
    else Android
        User->>Dist: Tap Download
        Dist->>Storage: GET /d/:releaseID
        Storage->>User: Download APK
    else Desktop
        User->>Dist: Click Download
        Dist->>Storage: GET /d/:releaseID
        Storage->>User: Download binary
    end
```

## პროდუქტის ჩამოტვირთვის გვერდი

ყოველ გამოქვეყნებულ პროდუქტს საჯარო გვერდი აქვს `/products/:slug`-ზე. გვერდი მოიცავს:

- **აპლიკაციის ხატი და სახელი** პროდუქტის კონფიგურაციიდან
- **პლატფორმის გამოვლენა** -- გვერდი ბრაუზერის User-Agent-ს იყენებს პირველ რიგში სწორი ჩამოტვირთვის ღილაკის სჩვენებლად
- **QR კოდი** -- ავტომატურად გენერირებული მობილური სკანირებისთვის
- **Release ისტორია** -- არჩეული variant-ის ყველა release, უახლესი პირველი
- **Changelog-ები** -- Release-ზე შენიშვნები inline ჩვენებით
- **მრავალი variant** -- თუ პროდუქტს რამდენიმე პლატფორმის variant-ი აქვს, მომხმარებლებს შორის გადართვა შეუძლიათ

## პლატფორმა-სპეციფიკური განაწილება

| პლატფორმა | მეთოდი | დეტალები |
|-----------|--------|---------|
| iOS | OTA `itms-services://`-ის მეშვეობით | Manifest plist + პირდაპირი IPA ჩამოტვირთვა. HTTPS სჭირდება. |
| Android | APK-ის პირდაპირი ჩამოტვირთვა | ბრაუზერი APK-ს ჩამოტვირთავს. მომხმარებელი "Install from unknown sources"-ს ჩართავს. |
| macOS | პირდაპირი ჩამოტვირთვა | DMG, PKG ან ZIP ფაილები ბრაუზერის მეშვეობით. |
| Windows | პირდაპირი ჩამოტვირთვა | EXE, MSI ან ZIP ფაილები ბრაუზერის მეშვეობით. |
| Linux | პირდაპირი ჩამოტვირთვა | DEB, RPM, AppImage ან tar.gz ფაილები ბრაუზერის მეშვეობით. |

## პირდაპირი ჩამოტვირთვის ბმულები

ყოველ release-ს პირდაპირი ჩამოტვირთვის URL-ი აქვს:

```
https://your-domain.com/d/:releaseID
```

ეს URL:
- ბინარულ ფაილს სწორი `Content-Type` და `Content-Disposition` header-ებით აბრუნებს
- HTTP Range request-ებს განახლებადი ჩამოტვირთვებისთვის მხარს უჭერს
- ჩამოტვირთვის counter-ს ზრდის
- ნებისმიერ HTTP კლიენტთან (curl, wget, ბრაუზერები) მუშაობს

## Event თვალყური

Dist სამი ტიპის event-ს ადევნებს თვალს:

| Event | გამომწვევი | თვალყურისდევნებული მონაცემები |
|-------|-----------|------------------------------|
| `visit` | მომხმარებელი პროდუქტის გვერდს ხსნის | IP, User-Agent, variant |
| `click` | მომხმარებელი ჩამოტვირთვის ღილაკს დააჭერს | IP, User-Agent, release ID |
| `download` | ფაილი სინამდვილეში ჩამოიტვირთება | IP, User-Agent, release ID |

Event-ები admin panel-ში ან CSV-ად ექსპორტით ნახვა შეიძლება:

```bash
curl -o events.csv http://localhost:8000/admin/exports/events.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## HTTPS მოთხოვნა

::: warning iOS-ს HTTPS სჭირდება
iOS OTA ინსტალაცია `itms-services://`-ის მეშვეობით სერვერს ვალიდური TLS სერთიფიკატით HTTPS-ის გამოყენებას მოითხოვს. ლოკალური ტესტირებისთვის შეგიძლიათ გამოიყენოთ `ngrok` ან `mkcert`. Production-ისთვის გამოიყენეთ Let's Encrypt-ით reverse proxy. იხ. [Production განასახება](/ka/dist/deployment/#production).
:::

## პლატფორმის სახელმძღვანელოები

- [iOS განაწილება](#ios) -- OTA ინსტალაცია, manifest გენერაცია, UDID მოწყობილობის binding
- [Android განაწილება](#android) -- APK განაწილება და ინსტალაცია
- [Desktop განაწილება](#desktop) -- macOS, Windows და Linux განაწილება

---

## iOS განაწილება {#ios}

Dist iOS OTA (Over-The-Air) განაწილების სრულ მხარდაჭერას უზრუნველყოფს, მათ შორის `itms-services://` manifest გენერაციას, UDID მოწყობილობის binding-ს ad-hoc provisioning-ისთვის და optional Apple Developer API ინტეგრაციას ავტომატური მოწყობილობის რეგისტრაციისთვის.

### iOS OTA-ს მოქმედების პრინციპი

```mermaid
sequenceDiagram
    participant User as iOS User
    participant Safari as Safari Browser
    participant Dist as Dist Server
    participant Apple as Apple Install Service

    User->>Safari: Open product page
    Safari->>Dist: GET /products/:slug
    Dist->>Safari: Show install button
    User->>Safari: Tap "Install"
    Safari->>Apple: itms-services://?action=download-manifest&url=...
    Apple->>Dist: GET /ios/:releaseID/manifest.plist
    Dist->>Apple: Return manifest XML
    Apple->>Dist: GET /d/:releaseID (download IPA)
    Dist->>Apple: Return IPA binary
    Apple->>User: Install app on device
```

iOS `itms-services://` პროტოკოლს იყენებს აპლიკაციების web გვერდიდან პირდაპირ ინსტალაციისთვის. ინსტალის ღილაკის შეხების შემდეგ Safari სისტემური installer-ისთვის გადასცემს, რომელიც:

1. Dist-სგან manifest plist-ს გამოიტანს
2. IPA ფაილს ჩამოტვირთავს
3. მოწყობილობაზე აპლიკაციას დააინსტალირებს

::: warning HTTPS სავალდებულოა
iOS OTA ინსტალაციას ვალიდური TLS სერთიფიკატით HTTPS სჭირდება. Self-signed სერთიფიკატები არ მუშაობს. ლოკალური ტესტირებისთვის გამოიყენეთ `ngrok` დროებითი HTTPS tunnel-ის შესაქმნელად.
:::

### Manifest გენერაცია

Dist ყოველი iOS release-ისთვის `manifest.plist` ფაილს ავტომატურად ქმნის. Manifest შემდეგ მისამართზე ემსახურება:

```
GET /ios/:releaseID/manifest.plist
```

Manifest შეიცავს:
- Bundle identifier (variant-ის identifier ველიდან)
- Bundle version (release-ის ვერსიიდან)
- ჩამოტვირთვის URL (`/d/:releaseID`-ზე მიმართული)
- აპლიკაციის სათაური

`itms-services://` ინსტალის ბმული:

```
itms-services://?action=download-manifest&url=https://your-domain.com/ios/rel_xxx/manifest.plist
```

ეს ბმული ავტომატურად შედის upload API პასუხში და პროდუქტის გვერდზე ჩანს.

### UDID მოწყობილობის Binding

Ad-hoc განაწილებისთვის iOS მოწყობილობები რეგისტრირებული უნდა იყოს აპლიკაციის provisioning profile-ში. Dist UDID binding flow-ს უზრუნველყოფს, რომელიც მომხმარებლებისგან მოწყობილობის იდენტიფიკატორებს გროვებს.

#### UDID Binding-ის მეკანიზმი

```mermaid
sequenceDiagram
    participant User as iOS User
    participant Safari as Safari
    participant Dist as Dist Server
    participant Settings as iOS Settings

    User->>Safari: Visit product page
    Safari->>Dist: GET /udid/profile.mobileconfig?variant=var_xxx
    Dist->>Safari: Return mobile config profile
    Safari->>Settings: Redirect to Settings
    Settings->>User: "Install Profile" prompt
    User->>Settings: Tap "Install"
    Settings->>Dist: POST /udid/callback (with UDID payload)
    Dist->>Dist: Store UDID + device info
    Dist->>Settings: Redirect to status page
    User->>Safari: GET /udid/status?variant=var_xxx
    Safari->>Dist: Check binding status
    Dist->>User: "Device registered" confirmation
```

#### UDID Endpoint-ები

| Endpoint | მეთოდი | აღწერა |
|----------|--------|--------|
| `/udid/profile.mobileconfig?variant=:variantID` | GET | Mobile configuration profile-ის ჩამოტვირთვა |
| `/udid/callback` | POST | iOS-იდან callback profile-ის ინსტალაციის შემდეგ (UDID-ს შეიცავს) |
| `/udid/status?variant=:variantID` | GET | მიმდინარე მოწყობილობის binding სტატუსის შემოწმება |

#### უსაფრთხოება

UDID binding flow ერთჯერადი nonce-ებს იყენებს replay შეტევების თავიდან ასაცილებლად:
- ყოველი profile ჩამოტვირთვა უნიკალურ nonce-ს ქმნის
- Nonce callback URL-ში ჩაშენებულია
- ერთჯერ გამოყენების შემდეგ nonce-ის ხელახალი გამოყენება შეუძლებელია
- Nonce-ები კონფიგურირებადი timeout-ის შემდეგ ვადასრულდება

### Apple Developer API ინტეგრაცია

Dist მოწყობილობებს Apple Developer ანგარიშთან ავტომატურად დაარეგისტრირებს, Apple Developer Portal-ში UDID-ების ხელით დამატების ნაბიჯი აღარ სჭირდება.

#### კონფიგურაცია

1. გადადით **Admin Panel > Settings > Apple Developer API**.
2. შეიყვანეთ App Store Connect API სერთიფიკატები:

| ველი | აღწერა |
|------|--------|
| Key ID | API Key ID (მაგ., "ABC123DEF4") |
| Issuer ID | Issuer ID (UUID ფორმატი) |
| Private Key | PEM-ფორმატის private key კონტენტი |
| Team ID | Apple Developer Team ID |

::: tip API გასაღებების შექმნა
[Apple Developer Portal](https://developer.apple.com/account/resources/authkeys/list)-ში შექმენით API გასაღები "Devices" ნებართვით. ჩამოტვირთეთ `.p8` private key ფაილი -- მხოლოდ ერთხელ ჩამოიტვირთება.
:::

#### მოწყობილობების რეგისტრაცია

კონფიგურაციის შემდეგ admin panel-იდან Apple-ში მოწყობილობების რეგისტრაცია შეიძლება:

**ერთი მოწყობილობა:**

```bash
curl -X POST http://localhost:8000/admin/api/devices/DEVICE_ID/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

**Batch რეგისტრაცია:**

```bash
curl -X POST http://localhost:8000/admin/api/devices/register-apple \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Apple API სტატუსის შემოწმება

```bash
curl http://localhost:8000/admin/api/apple/status \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### Apple-ში რეგისტრირებული მოწყობილობების ჩამოთვლა

```bash
curl http://localhost:8000/admin/api/apple/devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Ad-Hoc განაწილების სამუშაო ნაკადი

iOS ad-hoc განაწილების სრული სამუშაო ნაკადი:

1. **მომხმარებელი bind-ავს მოწყობილობას** -- ეწვევა პროდუქტის გვერდს, დააინსტალირებს mobileconfig profile-ს, UDID-ი გროვდება.
2. **ადმინი მოწყობილობას არეგისტრირებს** -- Admin panel-ში Apple-ში მოწყობილობის რეგისტრაცია (ან batch რეგისტრაციის გამოყენება).
3. **დეველოპერი IPA-ს ხელახლა ხელს აწერს** -- provisioning profile-ის განახლება ახალი მოწყობილობის ჩათვლით, IPA-ს ხელახლა ხელმოწერა.
4. **ახალი build-ის ატვირთვა** -- ხელახლა ხელმოწერილი IPA-ს Dist-ში ატვირთვა.
5. **მომხმარებელი დააინსტალირებს** -- მომხმარებელს ახლა შეუძლია პროდუქტის გვერდის მეშვეობით აპლიკაციის ინსტალაცია.

::: info Enterprise განაწილება
Apple Enterprise Developer ანგარიშის არსებობის შემთხვევაში UDID binding-ი შეიძლება გამოტოვდეს. Enterprise profile-ები ნებისმიერ მოწყობილობაზე ინსტალაციის საშუალებას იძლევა. Variant-ი შესაბამისად დააყენეთ და enterprise-ხელმოწერილი IPA-ები ატვირთეთ.
:::

### iOS მოწყობილობების მართვა

Admin panel-ში ან API-ის მეშვეობით ყველა bound მოწყობილობის ნახვა:

```bash
curl http://localhost:8000/admin/api/ios_devices \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

მოწყობილობების CSV-ად ექსპორტი:

```bash
curl -o devices.csv http://localhost:8000/admin/exports/ios_devices.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### შემდეგი ნაბიჯები

- [Android განაწილება](#android) -- Android APK განაწილება
- [Upload API](/ka/dist/api/#upload) -- iOS ატვირთვების CI/CD-იდან ავტომატიზება
- [Production განასახება](/ka/dist/deployment/#production) -- iOS OTA-ისთვის HTTPS კონფიგურაცია

---

## Android განაწილება {#android}

Dist-ში Android განაწილება მარტივია: ატვირთეთ APK ფაილი და მომხმარებლები პირდაპირ პროდუქტის გვერდიდან ჩამოტვირთავენ. Dist Android მოწყობილობებს ავტო-გამოავლენს და შესაბამის ჩამოტვირთვის ღილაკს ჩვენებს.

### მეკანიზმი

```mermaid
sequenceDiagram
    participant User as Android User
    participant Browser as Mobile Browser
    participant Dist as Dist Server
    participant Storage as File Storage

    User->>Browser: Open product page
    Browser->>Dist: GET /products/:slug
    Dist->>Browser: Detect Android, show APK download
    User->>Browser: Tap "Download"
    Browser->>Dist: GET /d/:releaseID
    Dist->>Storage: Serve APK file
    Storage->>Browser: Download APK
    Browser->>User: "Open" / Install prompt
```

iOS-ისგან განსხვავებით, Android ინსტალაციისთვის სპეციალური პროტოკოლი არ სჭირდება. APK ფაილი HTTP(S)-ის მეშვეობით პირდაპირ ჩამოიტვირთება და მომხმარებელი სისტემური package installer-ით დააინსტალირებს.

### Android Variant-ის კონფიგურაცია

პროდუქტისთვის Android variant-ის შექმნა:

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

::: tip არქიტექტურის Variant-ები
თუ ცალ-ცალკე APK-ებს arqitekt-ის მიხედვით build-ავთ, შექმენით მრავალი variant:
- `Android ARM64` (arch: `arm64-v8a`)
- `Android ARM` (arch: `armeabi-v7a`)
- `Android x86_64` (arch: `x86_64`)

Universal APK ან AAB-ის გაგზავნის შემთხვევაში, `universal` არქიტექტურის ერთი variant საკმარისია.
:::

### APK ფაილების ატვირთვა

#### სტანდარტული ატვირთვა

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk" \
  -F "version=2.1.0" \
  -F "build=210" \
  -F "changelog=Added dark mode support"
```

#### Smart ატვირთვა

Smart upload APK ფაილებიდან metadata-ს ავტო-ამოიღებს:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_android" \
  -F "app_file=@app-release.apk"
```

ამოიღება metadata-ი:
- Package name (`com.example.myapp`)
- Version name (`2.1.0`)
- Version code (`210`)
- აპლიკაციის ხატი
- მინიმალური SDK ვერსია

### მომხმარებლის ინსტალაცია

Android მოწყობილობაზე პროდუქტის გვერდის მონახულებისას:

1. გვერდი Android პლატფორმას ავტო-გამოავლენს.
2. მომხმარებელი **Download** ღილაკს დააჭერს.
3. ბრაუზერი APK ფაილს ჩამოტვირთავს.
4. Android APK-ს ინსტალაციის prompt-ს ჩვენებს.

::: warning Unknown Sources
Dist-სგან APK-ების ინსტალაციამდე მომხმარებლებმა მოწყობილობის პარამეტრებში "Install from unknown sources" (ან Android-ის ახალ ვერსიებზე "Install unknown apps") ჩართვა სჭირდება. ეს sideloaded აპლიკაციებისთვის Android-ის სტანდარტული მოთხოვნაა.
:::

### პირდაპირი ჩამოტვირთვის ბმული

ყოველ release-ს პირდაპირი ჩამოტვირთვის URL-ი აქვს, რომელიც ნებისმიერ HTTP კლიენტთან მუშაობს:

```bash
# Download via curl
curl -LO http://localhost:8000/d/rel_xxx

# Download via wget
wget http://localhost:8000/d/rel_xxx
```

ეს URL HTTP Range request-ებს ნელი კავშირებზე განახლებადი ჩამოტვირთვებისთვის მხარს უჭერს.

### შემდეგი ნაბიჯები

- [Desktop განაწილება](#desktop) -- macOS, Windows და Linux განაწილება
- [Release მართვა](/ka/dist/products/#releases) -- APK release-ების ვერსიები და მართვა
- [Upload API](/ka/dist/api/#upload) -- APK ატვირთვების CI/CD-იდან ავტომატიზება

---

## Desktop განაწილება {#desktop}

Dist desktop აპლიკაციებს (macOS, Windows, Linux) პირდაპირი ფაილის ჩამოტვირთვების მეშვეობით ანაწილებს. Desktop მომხმარებლები პროდუქტის გვერდს ეწვევიან, ჩამოტვირთვის ღილაკს დააჭერენ და პლატფორმისთვის installer ფაილს იღებენ.

### მხარდაჭერილი ფორმატები

| პლატფორმა | გავრცელებული ფორმატები | შენიშვნა |
|-----------|----------------------|---------|
| macOS | `.dmg`, `.pkg`, `.zip` | DMG disk image-ებისთვის, PKG installer-ებისთვის, ZIP app bundle-ებისთვის |
| Windows | `.exe`, `.msi`, `.zip` | EXE installer-ებისთვის, MSI Windows Installer-ისთვის, ZIP portable-ისთვის |
| Linux | `.deb`, `.rpm`, `.appimage`, `.tar.gz` | DEB Debian/Ubuntu-სთვის, RPM Fedora/RHEL-ისთვის, AppImage universal-ისთვის |

### Desktop Variant-ების კონფიგურაცია

შექმენით variant-ები მხარდაჭერილი ყოველი პლატფორმა-არქიტექტურის კომბინაციისთვის:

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

::: tip Universal ბინარული
Universal macOS ბინარულის build-ის შემთხვევაში შექმენით ერთი variant `arch: "universal"`-ით ცალ-ცალკე arm64 და x86_64 variant-ების ნაცვლად.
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
# DEB for Debian/Ubuntu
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

# AppImage (universal)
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

### პლატფორმის გამოვლენა

Dist-ს პროდუქტის გვერდი ვიზიტორის OS-ს User-Agent-ის მეშვეობით გამოავლენს და ემთხვევა ჩამოტვირთვის ღილაკს პირველ ადგილზე გამოიყვანს. Desktop მომხმარებლები პლატფორმის variant-ს ზევით ხედავს, სხვა პლატფორმები ქვევით ხელმისაწვდომია.

### Desktop Build-ების ატვირთვა

ატვირთვა მობილური პლატფორმებისნაირად მუშაობს:

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_macos_arm64" \
  -F "app_file=@MyApp-arm64.dmg" \
  -F "version=2.0.0" \
  -F "build=200" \
  -F "changelog=Native Apple Silicon support"
```

::: info Desktop-ისთვის ავტო-გამოვლენა არ არის
iOS IPA და Android APK ფაილებისგან განსხვავებით, desktop ბინარული ფაილები (DMG, EXE, DEB და სხვ.) სტანდარტიზებულ metadata-ს არ შეიცავს, Dist-ს ავტო-ამოიღება არ შეუძლია. Desktop build-ების ატვირთვისას ყოველთვის მიუთითეთ `version` და `build` explicitly.
:::

### CI/CD ინტეგრაციის მაგალითი

GitHub Actions workflow, რომელიც ყველა desktop პლატფორმისთვის build-ებს ატვირთავს:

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
      - name: Upload to Dist
        run: |
          curl -X POST ${{ secrets.DIST_URL }}/upload \
            -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
            -F "variant_id=${{ matrix.variant_id }}" \
            -F "app_file=@${{ matrix.file }}" \
            -F "version=${{ github.ref_name }}" \
            -F "build=${{ github.run_number }}"
```

### შემდეგი ნაბიჯები

- [iOS განაწილება](#ios) -- iOS OTA ინსტალაცია და UDID binding
- [Android განაწილება](#android) -- Android APK განაწილება
- [Upload API](/ka/dist/api/#upload) -- სრული upload endpoint-ის ცნობარი
