---
title: პროდუქტის მართვა
description: Dist-ში მრავალ-პლატფორმიანი პროდუქტების შექმნა და მართვა. პროდუქტები უმაღლეს დონის ერთეულია, რომელიც პლატფორმის variant-ებსა და release-ებს ერთ ჩამოტვირთვის გვერდზე აერთიანებს.
---
# პროდუქტის მართვა

პროდუქტები Dist-ში უმაღლეს დონის ორგანიზაციული ერთეულია. ყოველი პროდუქტი ერთ აპლიკაციას წარმოადგენს და შეიძლება შეიცავდეს მრავალ პლატფორმის variant-ს (iOS, Android, macOS, Windows, Linux). პროდუქტს აქვს საკუთარი საჯარო ჩამოტვირთვის გვერდი, ხატი და slug URL.

## კონცეფციები

```mermaid
graph TD
    PRODUCT["Product<br/>name · slug · icon · description"]
    VAR1["Variant: iOS<br/>com.example.app · ipa · arm64"]
    VAR2["Variant: Android<br/>com.example.app · apk"]
    VAR3["Variant: macOS<br/>dmg · arm64"]
    REL1["Release v1.0.0"]
    REL2["Release v1.1.0"]
    REL3["Release v1.0.0"]

    PRODUCT --> VAR1
    PRODUCT --> VAR2
    PRODUCT --> VAR3
    VAR1 --> REL1
    VAR1 --> REL2
    VAR2 --> REL3
```

- **Product**: ლოგიკური აპლიკაცია. უნიკალური slug-ი, რომელიც ჩამოტვირთვის გვერდის URL-ი ხდება (`/products/:slug`).
- **Variant**: პლატფორმა-სპეციფიკური build target პროდუქტის ქვეშ. იხ. [პლატფორმის Variant-ები](#variants).
- **Release**: სპეციფიკური ატვირთული build variant-ის ქვეშ. იხ. [Release მართვა](#releases).

## პროდუქტის შექმნა

### Admin Panel-ის მეშვეობით

1. Sidebar-ში **Products**-ზე გადადით.
2. დააჭირეთ **Create Product**.
3. შეავსეთ ველები:

| ველი | სავალდებულო | აღწერა |
|------|-------------|--------|
| Name | დიახ | ჩვენების სახელი (მაგ., "MyApp") |
| Slug | დიახ | URL იდენტიფიკატორი (მაგ., "myapp"). უნიკალური უნდა იყოს. |
| Description | არა | ჩამოტვირთვის გვერდზე ნაჩვენები მოკლე აპლიკაციის აღწერა |
| Icon | არა | აპლიკაციის ხატი (ატვირთული image ფაილად) |

4. დააჭირეთ **Save**.

### API-ის მეშვეობით

```bash
curl -X POST http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MyApp",
    "slug": "myapp",
    "description": "A cross-platform mobile app"
  }'
```

## პროდუქტების ჩამოთვლა

### Admin Panel-ის მეშვეობით

Admin panel-ის **Products** გვერდი ყველა პროდუქტს variant-ის რაოდენობითა და ჯამური ჩამოტვირთვებით ჩვენებს.

### API-ის მეშვეობით

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

პასუხი:

```json
{
  "ok": true,
  "data": [
    {
      "id": "prd_abc123",
      "name": "MyApp",
      "slug": "myapp",
      "description": "A cross-platform mobile app",
      "published": true,
      "created_at": "2025-01-15T10:30:00Z"
    }
  ]
}
```

## პროდუქტის განახლება

```bash
curl -X PUT http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MyApp Pro",
    "description": "Updated description"
  }'
```

## პროდუქტის წაშლა

::: danger Cascading წაშლა
პროდუქტის წაშლა მის ყველა variant-ს, release-სა და ატვირთულ ფაილს სამუდამოდ შლის.
:::

```bash
curl -X DELETE http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## გამოქვეყნება და გამოქვეყნების გაუქმება

პროდუქტების გამოქვეყნება ან გამოქვეყნების გაუქმება შეიძლება. გამოუქვეყნებელი პროდუქტები 404-ს აბრუნებს საჯარო ჩამოტვირთვის გვერდზე.

```bash
# Unpublish
curl -X PUT http://localhost:8000/admin/api/apps/prd_abc123/unpublish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"

# Publish
curl -X PUT http://localhost:8000/admin/api/apps/prd_abc123/publish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## საჯარო ჩამოტვირთვის გვერდი

ყოველ გამოქვეყნებულ პროდუქტს საჯარო ჩამოტვირთვის გვერდი აქვს:

```
https://your-domain.com/products/:slug
```

გვერდი მოიცავს:
- აპლიკაციის ხატს, სახელსა და აღწერას
- პლატფორმა-სპეციფიკურ ჩამოტვირთვის ღილაკებს (ავტო-გამოვლენილი ვიზიტორის მოწყობილობის მიხედვით)
- QR კოდს მობილური სკანირებისთვის
- Release ისტორიას ვერსიის ნომრებითა და changelog-ებით
- iOS `itms-services://` ბმულებს OTA ინსტალაციისთვის

## ID ფორმატი

პროდუქტის ID-ები `prd_` პრეფიქსს იყენებს რანდომული სტრინგით (მაგ., `prd_abc123`). ID-ები ავტომატურად გენერირდება და ვერ შეიცვლება.

## შემდეგი ნაბიჯები

- [პლატფორმის Variant-ები](#variants) -- iOS, Android და desktop variant-ების დამატება
- [Release მართვა](#releases) -- Build-ების ატვირთვა და მართვა
- [განაწილების მიმოხილვა](/ka/dist/distribution/) -- მომხმარებლებამდე Release-ების მიწოდება

---

## პლატფორმის Variant-ები {#variants}

Variant წარმოადგენს პლატფორმა-სპეციფიკური build target-ს პროდუქტის ქვეშ. ყოველ variant-ს აქვს საკუთარი პლატფორმა, იდენტიფიკატორი (bundle ID ან package name), არქიტექტურა და installer ტიპი. Release-ები სპეციფიკური variant-ებისთვის ატვირთდება.

### მხარდაჭერილი პლატფორმები

| პლატფორმა | იდენტიფიკატორის მაგალითი | Installer ტიპი | არქიტექტურა |
|-----------|------------------------|---------------|------------|
| `ios` | `com.example.myapp` | `ipa` | `arm64` |
| `android` | `com.example.myapp` | `apk` | `universal`, `arm64-v8a`, `armeabi-v7a` |
| `macos` | `com.example.myapp` | `dmg`, `pkg`, `zip` | `arm64`, `x86_64`, `universal` |
| `windows` | `com.example.myapp` | `exe`, `msi`, `zip` | `x64`, `arm64` |
| `linux` | `com.example.myapp` | `deb`, `rpm`, `appimage`, `tar.gz` | `x86_64`, `aarch64` |

### Variant-ის შექმნა

#### Admin Panel-ის მეშვეობით

1. გახსენით პროდუქტი, რომელსაც variant-ს დაამატებთ.
2. დააჭირეთ **Add Variant**.
3. შეავსეთ ველები:

| ველი | სავალდებულო | აღწერა |
|------|-------------|--------|
| Platform | დიახ | სამიზნე პლატფორმა (`ios`, `android`, `macos`, `windows`, `linux`) |
| Display Name | დიახ | ადამიანის-წასაკითხი სახელი (მაგ., "iOS", "Android ARM64") |
| Identifier | დიახ | Bundle ID ან package name |
| Architecture | არა | CPU არქიტექტურა |
| Installer Type | არა | ფაილის ტიპი (`ipa`, `apk`, `dmg` და სხვ.) |
| Minimum OS | არა | OS-ის მინიმალური ვერსიის მოთხოვნა |
| Sort Order | არა | ჩამოტვირთვის გვერდზე ჩვენების თანმიმდევრობა (ნაკლები = პირველი) |

4. დააჭირეთ **Save**.

#### API-ის მეშვეობით

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "ios",
    "display_name": "iOS",
    "identifier": "com.example.myapp",
    "arch": "arm64",
    "installer_type": "ipa",
    "min_os": "15.0"
  }'
```

პასუხი:

```json
{
  "ok": true,
  "data": {
    "id": "var_def456",
    "product_id": "prd_abc123",
    "platform": "ios",
    "display_name": "iOS",
    "identifier": "com.example.myapp",
    "arch": "arm64",
    "installer_type": "ipa",
    "min_os": "15.0",
    "published": true,
    "sort_order": 0
  }
}
```

### ტიპიური პროდუქტის კონფიგურაცია

ტიპიურ მრავალ-პლატფორმიანი პროდუქტს შეიძლება ჰქონდეს ეს variant-ები:

```
MyApp (Product)
├── iOS (com.example.myapp, ipa, arm64)
├── Android (com.example.myapp, apk, universal)
├── macOS Apple Silicon (com.example.myapp, dmg, arm64)
├── macOS Intel (com.example.myapp, dmg, x86_64)
├── Windows (com.example.myapp, exe, x64)
└── Linux (com.example.myapp, appimage, x86_64)
```

::: tip ერთი არქიტექტურა vs. მრავალი
Universal ბინარების მხარდამჭერი პლატფორმებისთვის (Android ან macOS) შეგიძლიათ შექმნათ ერთი variant `universal` არქიტექტურით. პლატფორმებისთვის, სადაც ცალ-ცალკე ბინარულებს აგზავნით არქიტექტურის მიხედვით, შექმენით ერთი variant თითო arch-ზე.
:::

### Variant-ის განახლება

```bash
curl -X PUT http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "display_name": "iOS (Ad-Hoc)",
    "min_os": "16.0"
  }'
```

### Variant-ის წაშლა

::: danger Cascading წაშლა
Variant-ის წაშლა მის ყველა release-სა და ატვირთულ ფაილს სამუდამოდ შლის.
:::

```bash
curl -X DELETE http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### Variant-ის სტატისტიკა

კონკრეტული variant-ის ჩამოტვირთვის სტატისტიკის მიღება:

```bash
curl http://localhost:8000/admin/api/variants/var_def456/stats \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### ID ფორმატი

Variant ID-ები `var_` პრეფიქსს იყენებს რანდომული სტრინგით (მაგ., `var_def456`).

### შემდეგი ნაბიჯები

- [Release მართვა](#releases) -- Build-ების ატვირთვა variant-ებზე
- [iOS განაწილება](/ka/dist/distribution/#ios) -- OTA და UDID binding-ისთვის iOS-სპეციფიკური variant-ის კონფიგურაცია
- [Desktop განაწილება](/ka/dist/distribution/#desktop) -- macOS, Windows და Linux განაწილების მოსაზრებები

---

## Release მართვა {#releases}

Release წარმოადგენს variant-ის ქვეშ ატვირთულ სპეციფიკურ build-ს. ყოველ release-ს აქვს ვერსიის სტრინგი, build ნომერი, changelog და ბინარული ფაილი. Release-ები პროდუქტის ჩამოტვირთვის გვერდზე საპირისპირო ქრონოლოგიური თანმიმდევრობით ჩანს.

### Release-ის ველები

| ველი | ტიპი | აღწერა |
|------|------|--------|
| `id` | string | ავტო-გენერირებული ID (მაგ., `rel_b1cqa`) |
| `variant_id` | string | მშობელი variant-ის ID |
| `version` | string | ვერსიის სტრინგი (მაგ., "1.2.0") |
| `build` | integer | Build ნომერი (მაგ., 120) |
| `changelog` | text | Release შენიშვნები (ჩამოტვირთვის გვერდზე ნაჩვენები) |
| `min_os` | string | OS-ის მინიმალური ვერსია |
| `channel` | string | განაწილების channel (მაგ., "internal", "beta", "production") |
| `size_bytes` | integer | ფაილის ზომა ბაიტებში |
| `sha256` | string | ატვირთული ფაილის SHA-256 hash |
| `download_count` | integer | ამ release-ის ჩამოტვირთვების რაოდენობა |
| `file_name` | string | ორიგინალი ფაილის სახელი |
| `file_ext` | string | ფაილის გაფართოება (მაგ., "ipa", "apk") |
| `created_at` | datetime | ატვირთვის timestamp |

### Release-ის ატვირთვა

#### სტანდარტული ატვირთვა

Build ფაილის ატვირთვა სპეციფიკური variant-ისთვის:

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0" \
  -F "build=120" \
  -F "channel=beta" \
  -F "changelog=Bug fixes and performance improvements"
```

პასუხი:

```json
{
  "ok": true,
  "data": {
    "app": {
      "id": "app_xxx",
      "name": "MyApp",
      "platform": "ios",
      "bundle_id": "com.example.myapp"
    },
    "release": {
      "id": "rel_b1cqa",
      "version": "1.2.0",
      "build": 120
    },
    "urls": {
      "page": "https://dist.example.com/products/myapp",
      "download": "https://dist.example.com/d/rel_b1cqa",
      "ios_manifest": "https://dist.example.com/ios/rel_b1cqa/manifest.plist",
      "ios_install": "itms-services://..."
    }
  }
}
```

#### Smart ატვირთვა

Smart upload endpoint-ი ატვირთული package-იდან metadata-ს ავტო-გამოავლენს:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

::: tip ავტო-გამოვლენა
Smart upload IPA და APK ფაილებიდან ამოიღებს:
- **Bundle ID / Package Name**
- **ვერსიის სტრინგი** (CFBundleShortVersionString / versionName)
- **Build ნომერი** (CFBundleVersion / versionCode)
- **აპლიკაციის ხატი** (ამოიღება და პროდუქტის ხატად ინახება)
- **OS-ის მინიმალური ვერსია**

upload მოთხოვნაში ნებისმიერი ავტო-გამოვლენილი ველის explicit მითითებით გადაფარვა შეიძლება.
:::

#### ატვირთვის ველები

| ველი | სავალდებულო | აღწერა |
|------|-------------|--------|
| `variant_id` | დიახ | სამიზნე variant-ის ID |
| `app_file` | დიახ | ბინარული ფაილი (IPA, APK, DMG და სხვ.) |
| `version` | არა | ვერსიის სტრინგი (IPA/APK-ისთვის ავტო-გამოვლენილი) |
| `build` | არა | Build ნომერი (IPA/APK-ისთვის ავტო-გამოვლენილი) |
| `channel` | არა | განაწილების channel |
| `min_os` | არა | OS-ის მინიმალური ვერსია |
| `changelog` | არა | Release შენიშვნები |

### ფაილების შენახვა

ატვირთული ფაილები შენახულია:

```
uploads/{product_id}/{variant_id}/{release_id}/filename.ext
```

ყოველ release-ს ასევე აქვს `meta.json` snapshot (მხოლოდ ლოკალური storage-ი) აღდგენისთვის.

::: info S3 Storage
S3-compatible storage-ის კონფიგურაციისას ფაილები კონფიგურირებულ bucket-ში ატვირთდება. storage path-ის სტრუქტურა იგივე რჩება. S3-ის კონფიგურაციისთვის იხ. [კონფიგურაცია](/ka/dist/deployment/#configuration).
:::

### ჩამოტვირთვის URL-ები

ყოველი release-ი რამდენიმე URL-ს გვაძლევს:

| URL | აღწერა |
|-----|--------|
| `/d/:releaseID` | პირდაპირი ბინარული ჩამოტვირთვა (HTTP Range request-ების მხარდაჭერა) |
| `/ios/:releaseID/manifest.plist` | iOS OTA manifest (`itms-services://` ბმულებისთვის) |
| `/products/:slug` | პროდუქტის ჩამოტვირთვის გვერდი |
| `/products/:slug?r=:releaseID` | პროდუქტის გვერდი კონკრეტული release-ის გამოყოფილი ჩვენებით |

### Release-ის წაშლა

```bash
curl -X DELETE http://localhost:8000/admin/api/releases/rel_b1cqa \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

::: warning
Release-ის წაშლა ატვირთულ ბინარულ ფაილსა და ყველა მასთან დაკავშირებულ metadata-ს სამუდამოდ შლის.
:::

### Release მონაცემების ექსპორტი

ყველა release-ის CSV-ად ექსპორტი ანგარიშგებისთვის:

```bash
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### CI/CD ინტეგრაცია

Dist CI/CD pipeline-ებიდან გამოსაძახებლად შექმნილია. ტიპიური GitHub Actions ნაბიჯი:

```yaml
- name: Upload to Dist
  run: |
    curl -X POST ${{ secrets.DIST_URL }}/upload \
      -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
      -F "variant_id=${{ secrets.DIST_VARIANT_ID }}" \
      -F "app_file=@build/output/MyApp.ipa" \
      -F "version=${{ github.ref_name }}" \
      -F "build=${{ github.run_number }}" \
      -F "changelog=${{ github.event.head_commit.message }}"
```

### შემდეგი ნაბიჯები

- [Upload API ცნობარი](/ka/dist/api/#upload) -- სრული upload endpoint-ის დოკუმენტაცია
- [iOS განაწილება](/ka/dist/distribution/#ios) -- iOS OTA manifest და ინსტალაცია
- [განაწილების მიმოხილვა](/ka/dist/distribution/) -- Release-ების მომხმარებლებამდე მიწოდება
