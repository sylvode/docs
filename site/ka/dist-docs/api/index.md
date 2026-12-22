---
title: API მიმოხილვა
description: "Dist REST API ცნობარი: Token-ზე დაფუძნებული ავთენტიფიკაცია, JSON პასუხები და build-ების ატვირთვის, პროდუქტების მართვისა და ანალიტიკის endpoint-ები."
---
# API მიმოხილვა

Dist REST API-ს build-ების ატვირთვის, პროდუქტების მართვისა და ანალიტიკის მოკითხვისთვის ექსპოზდება. CI/CD ატვირთვებიდან admin panel-ის ოპერაციებამდე ყველა პროგრამული ინტერაქცია ამ API-ს გადის.

## ბაზის URL

ყველა API endpoint Dist სერვერის URL-ის შედარებითია:

```
https://your-domain.com
```

## ავთენტიფიკაცია

დაცული endpoint-ები `X-Auth-Token` header-ს მოითხოვს. Dist ორ token scope-ს იყენებს:

| Scope | შეუძლია | Header |
|-------|---------|--------|
| `upload` | Build-ების ატვირთვა | `X-Auth-Token: YOUR_UPLOAD_TOKEN` |
| `admin` | სრული admin წვდომა (upload-ის ჩათვლით) | `X-Auth-Token: YOUR_ADMIN_TOKEN` |

Token-ები `config.json`-ში ან გარემოს ცვლადებით კონფიგურდება. იხ. [კონფიგურაცია](/ka/dist/deployment/#configuration).

::: warning
ვალიდური token-ის გარეშე დაცული endpoint-ებზე მოთხოვნები `401 Unauthorized` პასუხს იღებს.
:::

## პასუხის ფორმატი

ყველა JSON პასუხი ერთიანი სტრუქტურით:

**წარმატება:**

```json
{
  "ok": true,
  "data": { ... }
}
```

**შეცდომა:**

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

### შეცდომის კოდები

| კოდი | HTTP სტატუსი | აღწერა |
|------|-------------|--------|
| `BAD_REQUEST` | 400 | არასწორი მოთხოვნის პარამეტრები |
| `UNAUTHORIZED` | 401 | token-ი არ არის ან არასწორია |
| `FORBIDDEN` | 403 | Token-ს საჭირო scope-ი არ აქვს |
| `NOT_FOUND` | 404 | რესურსი ვერ მოიძებნა |
| `INTERNAL_ERROR` | 500 | სერვერის შეცდომა |

## Endpoint-ების შეჯამება

### საჯარო Endpoint-ები (ავთენტიფიკაცია არ სჭირდება)

| მეთოდი | Path | აღწერა |
|--------|------|--------|
| GET | `/products/:slug` | პროდუქტის ჩამოტვირთვის გვერდი (HTML) |
| GET | `/d/:releaseID` | ფაილის პირდაპირი ჩამოტვირთვა |
| GET | `/ios/:releaseID/manifest.plist` | iOS OTA manifest |
| GET | `/udid/profile.mobileconfig?variant=:id` | UDID binding profile |
| POST | `/udid/callback` | UDID callback (iOS-იდან) |
| GET | `/udid/status?variant=:id` | UDID binding სტატუსი |
| GET | `/healthz` | Health check |

### Upload Endpoint-ები (Upload Token)

| მეთოდი | Path | აღწერა |
|--------|------|--------|
| POST | `/upload` | Build ფაილის ატვირთვა |

### Admin Endpoint-ები (Admin Token)

| მეთოდი | Path | აღწერა |
|--------|------|--------|
| POST | `/admin/api/smart-upload` | Smart ატვირთვა ავტო-გამოვლენით |
| GET | `/admin/api/products` | პროდუქტების ჩამოთვლა |
| POST | `/admin/api/products` | პროდუქტის შექმნა |
| GET | `/admin/api/products/:id` | პროდუქტის მიღება variant-ებით |
| PUT | `/admin/api/products/:id` | პროდუქტის განახლება |
| DELETE | `/admin/api/products/:id` | პროდუქტის წაშლა |
| POST | `/admin/api/products/:id/variants` | Variant-ის შექმნა |
| PUT | `/admin/api/variants/:id` | Variant-ის განახლება |
| DELETE | `/admin/api/variants/:id` | Variant-ის წაშლა |
| GET | `/admin/api/variants/:id/stats` | Variant-ის სტატისტიკა |
| DELETE | `/admin/api/releases/:id` | Release-ის წაშლა |
| PUT | `/admin/api/apps/:id/publish` | App-ის გამოქვეყნება |
| PUT | `/admin/api/apps/:id/unpublish` | App-ის გამოქვეყნების გაუქმება |
| GET | `/admin/api/events` | Event-ების მოკითხვა |
| GET | `/admin/api/ios_devices` | iOS მოწყობილობების ჩამოთვლა |
| POST | `/admin/api/devices/:id/register-apple` | Apple-ში მოწყობილობის რეგისტრაცია |
| POST | `/admin/api/devices/register-apple` | Batch მოწყობილობების რეგისტრაცია |
| GET | `/admin/api/settings` | პარამეტრების მიღება |
| PUT | `/admin/api/settings` | პარამეტრების განახლება |
| GET | `/admin/api/upload-config` | Upload კონფიგურაციის მიღება |
| GET | `/admin/api/apple/status` | Apple API სტატუსი |
| GET | `/admin/api/apple/devices` | Apple-ში რეგისტრირებული მოწყობილობები |

### ექსპორტის Endpoint-ები (Admin Token)

| მეთოდი | Path | აღწერა |
|--------|------|--------|
| GET | `/admin/exports/releases.csv` | Release-ების ექსპორტი |
| GET | `/admin/exports/events.csv` | Event-ების ექსპორტი |
| GET | `/admin/exports/ios_devices.csv` | iOS მოწყობილობების ექსპორტი |

## ID ფორმატი

ყველა რესურსის ID-ები პრეფიქსი + რანდომული სტრინგის ფორმატს იყენებს:

| პრეფიქსი | რესურსი |
|---------|---------|
| `prd_` | Product |
| `var_` | Variant |
| `rel_` | Release |
| `app_` | App (legacy) |

## დეტალური ცნობარები

- [Upload API](#upload) -- Upload endpoint-ი ველის ცნობარითა და მაგალითებით
- [Admin API](#admin) -- სრული admin endpoint-ის დოკუმენტაცია

---

## Upload API {#upload}

Dist ორ upload endpoint-ს უზრუნველყოფს: სტანდარტული ატვირთვა explicit metadata-სთვის და smart ატვირთვა, რომელიც ატვირთული package-იდან metadata-ს ავტო-გამოავლენს.

### სტანდარტული ატვირთვა

```
POST /upload
Content-Type: multipart/form-data
X-Auth-Token: <upload_token or admin_token>
```

#### მოთხოვნის ველები

| ველი | სავალდებულო | ტიპი | აღწერა |
|------|-------------|------|--------|
| `variant_id` | დიახ | string | სამიზნე variant-ის ID (მაგ., `var_def456`) |
| `app_file` | დიახ | file | ბინარული ფაილი (IPA, APK, DMG, EXE და სხვ.) |
| `version` | არა | string | ვერსიის სტრინგი (მაგ., "1.2.0") |
| `build` | არა | integer | Build ნომერი (მაგ., 120) |
| `channel` | არა | string | განაწილების channel (მაგ., "internal", "beta") |
| `min_os` | არა | string | OS-ის მინიმალური ვერსია (მაგ., "15.0") |
| `changelog` | არა | string | Release შენიშვნების ტექსტი |

#### მაგალითი

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0" \
  -F "build=120" \
  -F "channel=beta" \
  -F "min_os=15.0" \
  -F "changelog=Bug fixes and performance improvements"
```

#### პასუხი (201 Created)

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
      "ios_install": "itms-services://?action=download-manifest&url=https://dist.example.com/ios/rel_b1cqa/manifest.plist"
    }
  }
}
```

`urls` ობიექტი გამოსაყენებელ ბმულებს გვაძლევს:
- `page` -- პროდუქტის ჩამოტვირთვის გვერდის URL
- `download` -- ბინარულის პირდაპირი ჩამოტვირთვის URL
- `ios_manifest` -- iOS manifest plist URL (მხოლოდ iOS variant-ებისთვის)
- `ios_install` -- სრული `itms-services://` ინსტალის URL (მხოლოდ iOS variant-ებისთვის)

### Smart ატვირთვა

```
POST /admin/api/smart-upload
Content-Type: multipart/form-data
X-Auth-Token: <admin_token>
```

Smart ატვირთვა სტანდარტული ატვირთვის იგივე ველებს იღებს, მაგრამ ატვირთული package-იდან metadata-ს ავტო-გამოავლენს.

::: tip ავტო-გამოვლენის ობიექტები
**IPA ფაილებისთვის**: bundle ID, ვერსია (CFBundleShortVersionString), build ნომერი (CFBundleVersion), app ხატი, iOS-ის მინიმალური ვერსია.

**APK ფაილებისთვის**: package name, version name, version code, app ხატი, მინიმალური SDK ვერსია.

Desktop ფორმატები (DMG, EXE, DEB და სხვ.) ავტო-გამოვლენას არ მხარს უჭერს. ვერსია და build explicit მიუთითეთ.
:::

#### მაგალითი

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

Explicit მითითებული ველები ავტო-გამოვლენილ მნიშვნელობებს გადაფარავს:

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0-rc1" \
  -F "changelog=Release candidate 1"
```

### შეცდომის პასუხები

#### Variant ID-ის გამოტოვება (400)

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

#### არასწორი Token (401)

```json
{
  "ok": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "invalid or missing auth token"
  }
}
```

#### Variant ვერ მოიძებნა (404)

```json
{
  "ok": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "variant not found"
  }
}
```

### CI/CD მაგალითები

#### GitHub Actions

```yaml
- name: Upload iOS build to Dist
  run: |
    RESPONSE=$(curl -s -X POST ${{ secrets.DIST_URL }}/upload \
      -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
      -F "variant_id=${{ secrets.DIST_IOS_VARIANT }}" \
      -F "app_file=@build/MyApp.ipa" \
      -F "version=${{ github.ref_name }}" \
      -F "build=${{ github.run_number }}" \
      -F "changelog=${{ github.event.head_commit.message }}")
    echo "Upload response: $RESPONSE"
    echo "Download URL: $(echo $RESPONSE | jq -r '.data.urls.page')"
```

#### GitLab CI

```yaml
upload:
  stage: deploy
  script:
    - |
      curl -X POST ${DIST_URL}/upload \
        -H "X-Auth-Token: ${DIST_UPLOAD_TOKEN}" \
        -F "variant_id=${DIST_VARIANT_ID}" \
        -F "app_file=@build/output/app-release.apk" \
        -F "version=${CI_COMMIT_TAG}" \
        -F "build=${CI_PIPELINE_IID}" \
        -F "channel=beta"
  only:
    - tags
```

#### Shell სკრიპტი

```bash
#!/bin/bash
# upload.sh - Upload a build to Dist
DIST_URL="https://dist.example.com"
TOKEN="your-upload-token"
VARIANT="var_def456"
FILE="$1"
VERSION="$2"

if [ -z "$FILE" ] || [ -z "$VERSION" ]; then
  echo "Usage: ./upload.sh <file> <version>"
  exit 1
fi

curl -X POST "${DIST_URL}/upload" \
  -H "X-Auth-Token: ${TOKEN}" \
  -F "variant_id=${VARIANT}" \
  -F "app_file=@${FILE}" \
  -F "version=${VERSION}" \
  -F "build=$(date +%s)"
```

### შემდეგი ნაბიჯები

- [Admin API](#admin) -- სრული admin endpoint-ის ცნობარი
- [Release მართვა](/ka/dist/products/#releases) -- ატვირთული release-ების მართვა
- [განაწილების მიმოხილვა](/ka/dist/distribution/) -- ატვირთვების მომხმარებლებამდე მიწოდება

---

## Admin API {#admin}

ყველა admin endpoint-ი admin-scoped token-ით `X-Auth-Token` header-ს მოითხოვს. Admin token-ებს ყველა API ოპერაციაზე სრული წვდომა აქვს, upload-ის ჩათვლით.

### პროდუქტები

#### პროდუქტების ჩამოთვლა

```
GET /admin/api/products
```

ყველა პროდუქტს საბაზო ინფორმაციით აბრუნებს.

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### პროდუქტის შექმნა

```
POST /admin/api/products
Content-Type: application/json
```

| ველი | სავალდებულო | აღწერა |
|------|-------------|--------|
| `name` | დიახ | პროდუქტის ჩვენების სახელი |
| `slug` | დიახ | URL იდენტიფიკატორი (უნიკალური) |
| `description` | არა | პროდუქტის აღწერა |

```bash
curl -X POST http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "MyApp", "slug": "myapp", "description": "Cross-platform app"}'
```

#### პროდუქტის მიღება

```
GET /admin/api/products/:productID
```

პროდუქტს ყველა variant-ით აბრუნებს.

#### პროდუქტის განახლება

```
PUT /admin/api/products/:productID
Content-Type: application/json
```

#### პროდუქტის წაშლა

```
DELETE /admin/api/products/:productID
```

::: danger Cascading წაშლა
პროდუქტის წაშლა მის ყველა variant-ს, release-სა და ატვირთულ ფაილს სამუდამოდ შლის.
:::

### Variant-ები

#### Variant-ის შექმნა

```
POST /admin/api/products/:productID/variants
Content-Type: application/json
```

| ველი | სავალდებულო | აღწერა |
|------|-------------|--------|
| `platform` | დიახ | `ios`, `android`, `macos`, `windows`, `linux` |
| `display_name` | დიახ | ადამიანის-წასაკითხი სახელი |
| `identifier` | დიახ | Bundle ID ან package name |
| `arch` | არა | CPU არქიტექტურა |
| `installer_type` | არა | ფაილის ტიპი (`ipa`, `apk`, `dmg` და სხვ.) |
| `min_os` | არა | OS-ის მინიმალური ვერსია |
| `sort_order` | არა | ჩვენების თანმიმდევრობა (ნაკლები = პირველი) |

#### Variant-ის განახლება

```
PUT /admin/api/variants/:variantID
Content-Type: application/json
```

#### Variant-ის წაშლა

```
DELETE /admin/api/variants/:variantID
```

::: danger Cascading წაშლა
Variant-ის წაშლა მის ყველა release-სა და ატვირთულ ფაილს სამუდამოდ შლის.
:::

#### Variant-ის სტატისტიკა

```
GET /admin/api/variants/:variantID/stats
```

Variant-ის ჩამოტვირთვის რაოდენობასა და სხვა სტატისტიკას აბრუნებს.

### Release-ები

#### Release-ის წაშლა

```
DELETE /admin/api/releases/:releaseID
```

Release-სა და ატვირთულ ბინარულ ფაილს შლის.

### გამოქვეყნება

კონტროლი, ხილულია თუ არა პროდუქტი/app საჯარო ჩამოტვირთვის გვერდზე.

#### გამოქვეყნება

```
PUT /admin/api/apps/:appID/publish
```

#### გამოქვეყნების გაუქმება

```
PUT /admin/api/apps/:appID/unpublish
```

### Event-ები

#### Event-ების მოკითხვა

```
GET /admin/api/events
```

ვიზიტის, კლიკის და ჩამოტვირთვის event-ებს აბრუნებს. ფილტრაციისთვის query პარამეტრებს მხარს უჭერს.

| პარამეტრი | აღწერა |
|-----------|--------|
| `type` | Event-ის ტიპი (`visit`, `click`, `download`) |
| `variant_id` | Variant-ის მიხედვით ფილტრი |
| `release_id` | Release-ის მიხედვით ფილტრი |

### iOS მოწყობილობები

#### მოწყობილობების ჩამოთვლა

```
GET /admin/api/ios_devices
```

UDID binding-ი დასრულებული ყველა iOS მოწყობილობას აბრუნებს.

#### Apple-ში მოწყობილობის რეგისტრაცია

```
POST /admin/api/devices/:deviceID/register-apple
```

ერთ მოწყობილობას Apple Developer ანგარიşşთან არარეგისტრირებს.

#### Batch მოწყობილობების რეგისტრაცია

```
POST /admin/api/devices/register-apple
```

ყველა გაუარარეგისტრირებელ მოწყობილობას Apple-ში ერთი batch ოპერაციით არარეგისტრირებს.

### Apple Developer API

#### სტატუსის შემოწმება

```
GET /admin/api/apple/status
```

აბრუნებს, კონფიგურირებული და ვალიდურია თუ არა Apple Developer API სერთიფიკატები.

#### Apple მოწყობილობების ჩამოთვლა

```
GET /admin/api/apple/devices
```

Apple Developer ანგარიşşში რეგისტრირებულ მოწყობილობებს აბრუნებს.

### პარამეტრები

#### პარამეტრების მიღება

```
GET /admin/api/settings
```

მიმდინარე სისტემის პარამეტრებს (დომენები, ორგანიზაცია, storage ტიპი) აბრუნებს.

#### პარამეტრების განახლება

```
PUT /admin/api/settings
Content-Type: application/json
```

განახლებადი ველები:
- `primary_domain` -- manifest-ებისა და callback-ებისთვის საჯარო URL
- `secondary_domains` -- CDN ან ალტერნატიული დომენები
- `organization` -- ორგანიზაციის სახელი iOS profile-ებში
- `storage_type` -- `local` ან `s3`
- S3 კონფიგურაცია (endpoint, bucket, გასაღებები, საჯარო URL)
- Apple Developer API სერთიფიკატები

#### Upload კონფიგურაციის მიღება

```
GET /admin/api/upload-config
```

მიმდინარე upload კონფიგურაციას storage ტიპისა და ლიმიტების ჩათვლით აბრუნებს.

### ექსპორტები

ექსტერნალური ანალიზისთვის მონაცემების CSV ფაილებად ექსპორტი:

| Endpoint | მონაცემები |
|----------|-----------|
| `GET /admin/exports/releases.csv` | ყველა release metadata-ით |
| `GET /admin/exports/events.csv` | ყველა event |
| `GET /admin/exports/ios_devices.csv` | ყველა iOS მოწყობილობა |

```bash
# Example: export all releases
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### შემდეგი ნაბიჯები

- [Upload API](#upload) -- Upload endpoint-ის ცნობარი
- [კონფიგურაცია](/ka/dist/deployment/#configuration) -- სერვერის კონფიგურაციის პარამეტრები
- [Production განასახება](/ka/dist/deployment/#production) -- Admin API-ის დაცვა
