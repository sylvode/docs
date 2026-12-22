---
title: Dist მიმოხილვა
description: Dist არის self-hosted მრავალ-პლატფორმიანი აპლიკაციის განაწილების პლატფორმა. ატვირთეთ iOS, Android, macOS, Windows და Linux build-ები, გენერირეთ ინსტალაციის გვერდები QR კოდებით და მართეთ release-ები სუფთა admin panel-ით.
---
# Dist

**Dist** (分发, "განაწილება" ჩინური) iOS, Android, macOS, Windows და Linux-ისთვის self-hosted აპლიკაციის განაწილების პლატფორმაა. ატვირთეთ build-ები, მიიღეთ ინსტალაციის გვერდები QR კოდებით და მართეთ release-ები სუფთა admin panel-ის მეშვეობით -- ყველაფერი ერთი Go ბინარულიდან embedded frontend-ითა და SQLite შენახვით.

Dist შექმნილია განვითარების გუნდებისთვის, QA ინჟინრებისა და კორპორატიული IT განყოფილებებისთვის, რომლებს სჭირდებათ კერძო, კონტროლირებადი აპლიკაციის განაწილების არხი -- ისეთი, რომელიც iOS OTA ინსტალაციას, Android APK განაწილებასა და desktop აპლიკაციის მიწოდებას ამუშავებს საჯარო app store-ებზე ან მესამე მხარის სერვისებზე დამოკიდებულების გარეშე.

## რატომ Dist?

საჯარო app store-ები განხილვის დაყოვნებებს, კონტენტის შეზღუდვებსა და კონფიდენციალობის პრობლემებს ახდენს. მესამე მხარის განაწილების სერვისები ჩამოტვირთვაზე გადასახადს იღებს და თქვენ მონაცემებს აკონტროლებს. Dist სრულ კონტროლს გაძლევთ:

- **Self-hosted.** თქვენი build-ები, სერვერი, მონაცემები. ვენდორ lock-in-ი არ არის, ჩამოტვირთვაზე გადასახადი არ არის.
- **მრავალ-პლატფორმიანი.** ერთი პროდუქტის გვერდი iOS, Android, macOS, Windows და Linux build-ებს ავტომატური პლატფორმის გამოვლენით ემსახურება.
- **ნულოვანი დეპენდენციები.** ერთი Go ბინარული embedded SQLite-ით. Redis-ი არ არის, PostgreSQL-ი არ არის, message queue-ი არ არის.
- **iOS OTA განაწილება.** `itms-services://` manifest-ის გენერაციის, UDID მოწყობილობის binding-ისა და Apple Developer API ინტეგრაციის სრული მხარდაჭერა ad-hoc provisioning-ისთვის.

## ძირითადი ფუნქციები

<div class="vp-features">

- **Smart Upload** -- IPA და APK package-ებიდან აპლიკაციის metadata-ს (bundle ID, ვერსია, ხატი) ავტო-გამოვლენა. უბრალოდ ატვირთეთ ფაილი და Dist დანარჩენს ამუშავებს.

- **პროდუქტის გვერდები** -- საჯარო ჩამოტვირთვის გვერდები QR კოდებით, პლატფორმის გამოვლენით და release-ზე changelog-ებით. გაუზიარეთ ერთი URL ყველა პლატფორმისთვის.

- **iOS UDID Binding** -- მოწყობილობის რეგისტრაციის flow ad-hoc განაწილებისთვის. მომხმარებლები მოწყობილობის UDID-ს guided mobile config profile-ის მეშვეობით bind-ავენ, ადმინებს Apple Developer API-ის მეშვეობით მოწყობილობების ავტო-რეგისტრაცია შეუძლიათ.

- **S3/R2 Storage** -- სკალირებადი ფაილების hosting-ისთვის optional S3-compatible object storage-ი (Cloudflare R2, AWS S3, MinIO). ლოკალური storage-ი out of the box მუშაობს.

- **Admin Panel** -- სრულფასოვანი Vue 3 admin panel პროდუქტების, variant-ების, release-ების, მოწყობილობებისა და სისტემის პარამეტრების სამართავად. ჩინური და ინგლისური UI-ს მხარდაჭერა.

- **Token ავთენტიფიკაცია** -- ცალკე upload და admin token scopes. CI/CD pipeline-ები upload token-ებს იყენებს; ადმინები admin token-ებს სრული კონტროლისთვის.

- **Event თვალყური** -- გვერდის ვიზიტების, ჩამოტვირთვის კლიკებისა და ფაილის ჩამოტვირთვების თვალყური release-ის მიხედვით. ექსპორტი CSV-ად ანალიტიკისთვის.

</div>

## არქიტექტურა

```mermaid
graph TB
    CLIENT["Browser / CI Pipeline"]

    subgraph Server["Dist Server (Go + Gin)"]
        ROUTER["Gin Router"]
        AUTH["Auth Middleware<br/>X-Auth-Token"]
        HANDLERS["Handlers<br/>Upload · Download · Admin · UDID"]
        EMBED["Embedded Frontend<br/>Public Page (Vue 3) · Admin Panel (Vue 3)"]
        GORM["GORM ORM"]
    end

    subgraph Storage["Storage Layer"]
        SQLITE["SQLite Database"]
        FILES["File Storage<br/>Local or S3/R2"]
    end

    CLIENT --> ROUTER
    ROUTER --> AUTH
    AUTH --> HANDLERS
    ROUTER --> EMBED
    HANDLERS --> GORM
    GORM --> SQLITE
    HANDLERS --> FILES
```

## მონაცემთა მოდელი

```mermaid
graph LR
    PRODUCT["Product<br/>(e.g. MyApp)"]
    VARIANT_IOS["Variant: iOS<br/>com.example.myapp"]
    VARIANT_ANDROID["Variant: Android<br/>com.example.myapp"]
    VARIANT_MAC["Variant: macOS<br/>arm64 · dmg"]
    REL1["Release v1.0.0<br/>build 100"]
    REL2["Release v1.1.0<br/>build 110"]
    REL3["Release v1.0.0<br/>build 100"]

    PRODUCT --> VARIANT_IOS
    PRODUCT --> VARIANT_ANDROID
    PRODUCT --> VARIANT_MAC
    VARIANT_IOS --> REL1
    VARIANT_IOS --> REL2
    VARIANT_ANDROID --> REL3
```

- **Product**: ლოგიკური აპლიკაცია სახელით, slug-ით, ხატით და აღწერით. ერთი პროდუქტის გვერდი ყველა პლატფორმას ემსახურება.
- **Variant**: პლატფორმა-სპეციფიკური build target (iOS, Android, macOS, Windows, Linux) საკუთარი იდენტიფიკატორით, არქიტექტურით და installer ტიპით.
- **Release**: სპეციფიკური ატვირთული build ვერსიით, build ნომრით, changelog-ით და ბინარული ფაილით.

## სწრაფი ინსტალაცია

```bash
docker run -d --name dist -p 8000:8000 dist/dist:latest
```

ეწვიეთ `http://localhost:8000/admin` და შედით `dev-admin-token` token-ით.

სრული კონფიგურაციის ინსტრუქციებისთვის Docker Compose-ის, source build-ებისა და production კონფიგურაციის ჩათვლით იხილეთ [ინსტალაციის სახელმძღვანელო](/ka/dist/getting-started/installation).

## დოკუმენტაციის სექციები

| სექცია | აღწერა |
|--------|--------|
| [ინსტალაცია](/ka/dist/getting-started/installation) | Dist-ს Docker-ით ინსტალაცია ან source-დან build |
| [სწრაფი დაწყება](/ka/dist/getting-started/installation#quickstart) | Dist-ს გაშვება და პირველი build-ის ატვირთვა 5 წუთში |
| [პროდუქტის მართვა](/ka/dist/products/) | მრავალ-პლატფორმიანი პროდუქტების შექმნა და მართვა |
| [პლატფორმის Variant-ები](/ka/dist/products/#variants) | iOS, Android და desktop variant-ების კონფიგურაცია |
| [Release მართვა](/ka/dist/products/#releases) | Release-ების ატვირთვა, ვერსიები და მართვა |
| [განაწილების მიმოხილვა](/ka/dist/distribution/) | Dist-ს მეშვეობით მომხმარებლებამდე აპლიკაციების მიწოდება |
| [iOS განაწილება](/ka/dist/distribution/#ios) | iOS OTA ინსტალაცია, manifest გენერაცია, UDID binding |
| [Android განაწილება](/ka/dist/distribution/#android) | Android APK განაწილება |
| [Desktop განაწილება](/ka/dist/distribution/#desktop) | macOS, Windows და Linux განაწილება |
| [API მიმოხილვა](/ka/dist/api/) | REST API ცნობარი |
| [Upload API](/ka/dist/api/#upload) | Build-ების ატვირთვა API-ს ან CI/CD-ის მეშვეობით |
| [Admin API](/ka/dist/api/#admin) | სრული admin API ცნობარი |
| [კონფიგურაცია](/ka/dist/deployment/#configuration) | ყველა კონფიგურაციის პარამეტრი |
| [Docker განასახება](/ka/dist/deployment/#docker) | Docker და Docker Compose განასახება |
| [Production განასახება](/ka/dist/deployment/#production) | Reverse proxy, TLS, backup-ები და მონიტორინგი |
| [პრობლემების მოგვარება](/ka/dist/troubleshooting/) | გავრცელებული პრობლემები და გადაწყვეტები |

## პროექტის ინფო

- **ლიცენზია:** MIT
- **ენა:** Go 1.25+ (backend), Vue 3 + Vite (frontend)
- **მონაცემთა ბაზა:** SQLite (GORM-ის მეშვეობით)
- **საცავი:** [github.com/sylvode/dist](https://github.com/sylvode/dist)
- **ორგანიზაცია:** [Sylvode](https://github.com/sylvode)
