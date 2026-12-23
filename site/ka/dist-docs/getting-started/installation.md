---
title: ინსტალაცია
description: Dist-ს ინსტალაცია Docker-ის, Docker Compose-ის გამოყენებით ან Go-სა და Node.js-ით source-დან build.
---
# ინსტალაცია

Dist ინსტალაციის ორ მეთოდს მხარს უჭერს: Docker (სასურველია) და source-დან build.

::: tip სასურველია
**Docker** დაწყების ყველაზე სწრაფი გზაა. ერთი ბრძანება სრულად მოქმედ Dist ინსტანციას გაძლევთ build ინსტრუმენტების გარეშე.
:::

## წინაპირობები

| მოთხოვნა | მინიმუმი | შენიშვნა |
|----------|---------|----------|
| Docker | 20.10+ | ან Podman 3.0+ |
| Go (მხოლოდ source build-ისთვის) | 1.25+ | Docker-ისთვის არ სჭირდება |
| Node.js (მხოლოდ source build-ისთვის) | 20+ | Frontend-ის build-ისთვის |
| სადისკო სივრცე | 100 MB | პლუს ატვირთული build-ებისთვის |

## მეთოდი 1: Docker (სასურველია)

გადმოწიეთ და გაუშვით ოფიციალური image:

```bash
docker run -d \
  --name dist \
  -p 8000:8000 \
  ghcr.io/sylvode/dist:latest
```

ეწვიეთ `http://localhost:8000/admin` და შედით ნაგულისხმევი token-ით `dev-admin-token`.

::: warning უსაფრთხოება
ნაგულისხმევი token-ები მხოლოდ განვითარებისთვისაა. Dist-ს ინტერნეტზე გამოსაქვეყნებლად უსაფრთხო token-ების კონფიგურაციისთვის იხილეთ [Production განასახება](/ka/dist/deployment/#production).
:::

### მდგრადი შენახვით

მონაცემთა ბაზისა და ატვირთული ფაილებისთვის volume-ების mount-ი:

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

### Custom კონფიგურაციით

ყველა პარამეტრის სრული კონტროლისთვის `config.json` ფაილის mount-ი:

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  -v ./config.json:/app/config.json:ro \
  ghcr.io/sylvode/dist:latest
```

ყველა ხელმისაწვდომი პარამეტრისთვის იხილეთ [კონფიგურაციის ცნობარი](/ka/dist/deployment/#configuration).

### გარემოს ცვლადები

კონფიგ ფაილის გარეშე კონფიგურაციის მნიშვნელობების გადაფარვა:

```bash
docker run -d \
  --name dist \
  -p 8000:8000 \
  -e DIST_ADMIN_TOKEN=your-secret-admin-token \
  -e DIST_UPLOAD_TOKEN=your-secret-upload-token \
  -e DIST_PRIMARY_DOMAIN=https://dist.example.com \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

| ცვლადი | აღწერა | ნაგულისხმევი |
|--------|--------|-------------|
| `DIST_PORT` | HTTP პორტი | `8000` |
| `DIST_DATA_DIR` | მონაცემთა ბაზის დირექტორია | `data` |
| `DIST_PRIMARY_DOMAIN` | საჯარო დომენის URL | `http://localhost:8000` |
| `DIST_ADMIN_TOKEN` | Admin token | `dev-admin-token` |
| `DIST_UPLOAD_TOKEN` | Upload token | `dev-upload-token` |

## მეთოდი 2: Docker Compose

შექმენით `docker-compose.yml`:

```yaml
version: "3.8"
services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    container_name: dist
    restart: unless-stopped
    ports:
      - "8000:8000"
    environment:
      DIST_ADMIN_TOKEN: your-secret-admin-token
      DIST_UPLOAD_TOKEN: your-secret-upload-token
      DIST_PRIMARY_DOMAIN: https://dist.example.com
    volumes:
      - ./data:/data
      - ./uploads:/app/uploads
```

სერვისის გაშვება:

```bash
docker compose up -d
```

## მეთოდი 3: Source-დან Build

და-clone-ეთ საცავი:

```bash
git clone https://github.com/sylvode/dist.git
cd dist
```

### Make-ის გამოყენება

Makefile სრულ build-ს ავტომატიზაციას უკეთებს:

```bash
make build   # builds frontend + backend
make run     # starts the server
```

### ხელით Build

Build-ის პირველ ეტაპზე Frontend აპლიკაციები, შემდეგ Go backend:

```bash
# Build the public download page
cd web/front && npm ci && npm run build && cd ../..

# Build the admin panel
cd web/admin && npm ci && npm run build && cd ../..

# Build the Go binary
go build -o dist ./cmd/server
```

Frontend `internal/web/dist/`-ში compile-ს და `go:embed`-ის მეშვეობით Go ბინარულში embed-ს. შედეგი `dist` ბინარული სრულად self-contained-ია.

### ბინარულის გაშვება

```bash
./dist
```

Dist ნაგულისხმევად 8000 პორტზე იწყება. SQLite მონაცემთა ბაზა ავტომატურად `data/` დირექტორიაში იქმნება.

## ინსტალაციის გადამოწმება

გახსენით ბრაუზერი `http://localhost:8000/admin`-ზე და შედით admin token-ით. უნდა დაინახოთ admin dashboard.

შეამოწმეთ health endpoint:

```bash
curl http://localhost:8000/healthz
```

მოსალოდნელი პასუხი:

```json
{"ok": true}
```

## შემდეგი ნაბიჯები

- [სწრაფი დაწყება](#quickstart) -- პირველი build-ის ატვირთვა 5 წუთში
- [კონფიგურაციის ცნობარი](/ka/dist/deployment/#configuration) -- ყველა კონფიგურაციის პარამეტრი
- [Docker განასახება](/ka/dist/deployment/#docker) -- Docker Compose და მრავალ-არქიტექტურიანი build-ები

---

## სწრაფი დაწყება {#quickstart}

ეს სახელმძღვანელო Dist-ს გაშვებას, პროდუქტის შექმნას, build-ის ატვირთვასა და ჩამოტვირთვის გვერდის გაზიარებას გაჩვენებთ -- ყველაფერი 5 წუთზე ნაკლებ დროში.

### ნაბიჯი 1: Dist-ს გაშვება

```bash
docker run -d --name dist -p 8000:8000 ghcr.io/sylvode/dist:latest
```

ბრაუზერში გახსენით `http://localhost:8000/admin`. შედით ნაგულისხმევი admin token-ით: `dev-admin-token`.

### ნაბიჯი 2: პროდუქტის შექმნა

1. Admin panel-ში sidebar-ში დააჭირეთ **Products**.
2. დააჭირეთ **Create Product**.
3. შეავსეთ პროდუქტის დეტალები:
   - **Name**: თქვენი აპლიკაციის სახელი (მაგ., "MyApp")
   - **Slug**: URL-ფრენდლი იდენტიფიკატორი (მაგ., "myapp") -- ეს გახდება ჩამოტვირთვის გვერდის URL
   - **Description**: თქვენი აპლიკაციის მოკლე აღწერა
4. დააჭირეთ **Save**.

### ნაბიჯი 3: Variant-ის დამატება

Variant წარმოადგენს პლატფორმა-სპეციფიკური build target-ს. ყოველ პროდუქტს მრავალი variant-ი შეიძლება ჰქონდეს (iOS, Android, macOS და სხვ.).

1. ახლახან შექმნილი პროდუქტი გახსენით.
2. დააჭირეთ **Add Variant**.
3. Variant-ის კონფიგურაცია:
   - **Platform**: სამიზნე პლატფორმის არჩევა (მაგ., "ios")
   - **Display Name**: ადამიანის-წასაკითხი სახელი (მაგ., "iOS App Store")
   - **Identifier**: Bundle ID ან package name (მაგ., "com.example.myapp")
   - **Architecture**: CPU არქიტექტურა (მაგ., "arm64")
   - **Installer Type**: ფაილის ტიპი (მაგ., "ipa", "apk", "dmg")
4. დააჭირეთ **Save**.

### ნაბიჯი 4: Build-ის ატვირთვა

#### Admin Panel-ის მეშვეობით

1. შექმნილ variant-ზე გადადით.
2. დააჭირეთ **Upload Release**.
3. აირჩიეთ build ფაილი (IPA, APK, DMG და სხვ.).
4. შეავსეთ ვერსია და changelog (optional -- Dist IPA/APK metadata-დან ავტო-გამოავლენს).
5. დააჭირეთ **Upload**.

#### API-ის მეშვეობით (CI/CD)

პირდაპირ build pipeline-დან ატვირთვა:

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: dev-upload-token" \
  -F "variant_id=var_xxxxx" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.0.0" \
  -F "changelog=Initial release"
```

::: tip Smart Upload
ავტომატური metadata გამოვლენისთვის გამოიყენეთ smart upload endpoint:
```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: dev-admin-token" \
  -F "variant_id=var_xxxxx" \
  -F "app_file=@build/MyApp.ipa"
```
ეს ავტომატურად ამოიღებს bundle ID-ს, ვერსიას, build ნომერს და ხატს ატვირთული package-იდან.
:::

### ნაბიჯი 5: ჩამოტვირთვის გვერდის გაზიარება

თქვენი აპლიკაცია ახლა ხელმისაწვდომია:

```
http://localhost:8000/products/myapp
```

ეს გვერდი მოიცავს:

- **პლატფორმის გამოვლენა** -- ვიზიტორის მოწყობილობის მიხედვით ავტომატურად ჩვენებს სწორ ჩამოტვირთვის ღილაკს.
- **QR კოდი** -- სკანირება მობილურ მოწყობილობაზე ჩამოტვირთვის გვერდის გასახსნელად.
- **Release-ზე changelog-ები** -- ყოველი release ჩვენებს ვერსიასა და changelog-ს.
- **iOS OTA ინსტალაცია** -- iOS build-ები `itms-services://`-ს პირდაპირი ინსტალაციისთვის გამოიყენებს (production-ში HTTPS სჭირდება).

გაუზიარეთ ეს URL ან QR კოდი ტესტერებსა და დაინტერესებულ მხარეებს.

### შემდეგია?

| მიზანი | სახელმძღვანელო |
|--------|---------------|
| iOS ad-hoc განაწილების UDID binding-ით კონფიგურაცია | [iOS განაწილება](/ka/dist/distribution/#ios) |
| სკალირებადი ფაილების storage-ისთვის S3/R2-ის კონფიგურაცია | [კონფიგურაცია](/ka/dist/deployment/#configuration) |
| CI/CD-დან ატვირთვების ავტომატიზება | [Upload API](/ka/dist/api/#upload) |
| Nginx-ის მიღმა HTTPS-ით განასახება | [Production განასახება](/ka/dist/deployment/#production) |
| Android, macOS და Windows variant-ების დამატება | [პლატფორმის Variant-ები](/ka/dist/products/#variants) |
