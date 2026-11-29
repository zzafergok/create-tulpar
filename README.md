<div align="center">

# `create-tulpar`

**Official CLI scaffolder for the TULPAR Ecosystem**  
_Production-ready Backend, Web & Mobile starter templates — standalone or wired together as a full-stack workspace._

[![npm version](https://img.shields.io/npm/v/create-tulpar?color=0ea5e9&label=npm)](https://www.npmjs.com/package/create-tulpar)
[![node version](https://img.shields.io/badge/node-%3E%3D20.0.0-22c55e)](https://nodejs.org/)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[🌍 English](#-english) &nbsp;·&nbsp; [🇹🇷 Türkçe](#-türkçe)

</div>

---

## 🌍 English

### What is `create-tulpar`?

`create-tulpar` is a lightweight CLI that scaffolds production-grade projects from the **TULPAR** template family. Instead of bundling stale copies of template code inside the npm package, it references the official `zzafergok/tulpar-*` GitHub repositories directly, strips `.git` history, renames manifests/module imports to match your project, generates fresh secrets in `.env` / `.env.local`, and automatically wires frontend/mobile clients to your chosen backend port when creating a full-stack combination.

### Prerequisites

- **Node.js `>= 20.0.0`** (required only to run `create-tulpar`)
- **Git** (optional, for automatic `git init`)
- Target stack toolchain (`docker`, `pnpm`, `go`, `uv`, `cargo`, `flutter`, etc.) — check what is already installed on your machine anytime with:

```bash
npx create-tulpar doctor
```

---

### Quick Start

```bash
# 1. Interactive Wizard (recommended — supports Single & Full-Stack modes)
npx create-tulpar

# 2. Create a single template directly
npx create-tulpar my-api --template tulpar-br

# 3. Create a full-stack workspace (Go API + Next.js Web + Flutter Mobile)
npx create-tulpar my-platform --template tulpar-bg,tulpar-fb,tulpar-mfb

# 4. Other package managers
pnpm create tulpar
npm create tulpar@latest
```

---

### Step-by-Step Guide

#### Step 1 — Choose Installation Mode

When you run `npx create-tulpar`, the wizard asks you to pick:

1. **Tekli Şablon (Single Template):** Scaffolds a single project directly inside `./<project-name>`.
2. **Full-Stack Kombinasyon (Multi-Template Workspace):** Combines up to one **Backend**, one **Web**, and one **Mobile** template inside `./<project-name>/apps/{api,web,mobile}` and wires them together.

#### Step 2 — Pick Your Stack

- **Single Mode:** Choose a category (`Backend`, `Web`, `Mobile`) and select any of the 10 templates.
- **Full-Stack Mode:** Choose your ecosystem backbone:
  - **PostgreSQL REST Backend + Clients:** Pair one backend (`tulpar-bn`, `tulpar-bg`, `tulpar-bp`, or `tulpar-br`) with `tulpar-fb` (Next.js BFF) and/or `tulpar-mfb` (Flutter REST) or `tulpar-mrb` (Expo Monorepo).
  - **Firebase Ecosystem:** Pair `tulpar-ff` (Next.js Firebase) with `tulpar-mff` (Flutter Firebase) or `tulpar-mrf` (Expo Firebase).

#### Step 3 — Automatic Hydration & Cross-Stack Wiring

Once downloaded, `create-tulpar` automatically adapts each template to your project name:

| Stack                     | Templates                                                         | What Gets Transformed Automatically                                                                             |
| :------------------------ | :---------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------- |
| **Node / Next.js / Expo** | `tulpar-bn`, `tulpar-fb`, `tulpar-ff`, `tulpar-mrb`, `tulpar-mrf` | Updates root `package.json` `"name"`                                                                            |
| **Go**                    | `tulpar-bg`                                                       | Rewrites `go.mod` module (`github.com/<org>/<name>`) and updates all internal `.go` imports                     |
| **Python**                | `tulpar-bp`                                                       | Updates `pyproject.toml` `name`                                                                                 |
| **Rust**                  | `tulpar-br`                                                       | Updates `[app] name` and `[jwt] issuer` inside `config/base.toml`                                               |
| **Flutter**               | `tulpar-mfb`, `tulpar-mff`                                        | Updates `pubspec.yaml` `name` (`snake_case`) and rewrites `package:.../` Dart imports across `lib/` and `test/` |

And for environment files (unless `--no-env` is passed):

- Copies `.env.example` into `.env` (or `.env.local` for Next.js).
- Replaces placeholder `JWT_*SECRET` / `CRON_SECRET` / `APP__JWT__*SECRET` values with fresh 64-character cryptographic hex secrets.
- **Auto-Wiring in Full-Stack Mode:**
  - `tulpar-fb` (`.env.local`): Uncomments and sets `BACKEND_API_URL=http://localhost:<BACKEND_PORT>/api/v1` and `/auth/*` paths, disabling demo auth fallback (`ALLOW_DEMO_AUTH=false`).
  - `tulpar-mfb` (`.env`): Sets `USE_REST_AUTH=true` and `API_BASE_URL=http://localhost:<BACKEND_PORT>/api/v1`.
  - Backend `.env`: Ensures `http://localhost:3000` is permitted in `CORS_ORIGINS` when paired with Web.

#### Step 4 — Workspace Structure (Full-Stack Mode)

```text
my-platform/
├── apps/
│   ├── api/            # Selected backend (e.g. tulpar-bg / tulpar-br / tulpar-bp / tulpar-bn)
│   ├── web/            # Selected web app (tulpar-fb / tulpar-ff)
│   └── mobile/         # Selected mobile app (tulpar-mfb / tulpar-mff / tulpar-mrb / tulpar-mrf)
├── .gitignore
└── README.md           # Generated summary of ports, commands & auto-wired links
```

---

### Supported Templates (`create-tulpar list`)

| Category    | ID           | Stack                                                         | Auth / DB        | Default Port |
| :---------- | :----------- | :------------------------------------------------------------ | :--------------- | :----------- |
| **Backend** | `tulpar-bn`  | Node.js + Fastify 5 + Drizzle + Zod + BullMQ                  | PostgreSQL + JWT | `:3001`      |
| **Backend** | `tulpar-bg`  | Go + chi v5 + `oapi-codegen` + `sqlc` + River                 | PostgreSQL + JWT | `:8080`      |
| **Backend** | `tulpar-bp`  | Python 3.14 + FastAPI + async SQLAlchemy 2.0 + Taskiq         | PostgreSQL + JWT | `:8000`      |
| **Backend** | `tulpar-br`  | Rust (2024) + Axum 0.8 + SQLx + Tokio + Apalis                | PostgreSQL + JWT | `:3002`      |
| **Web**     | `tulpar-fb`  | Next.js 16 + React 19 + React Query + Zustand + BFF Proxy     | Backend REST     | `:3000`      |
| **Web**     | `tulpar-ff`  | Next.js 16 + React 19 + Firebase Auth/Firestore + Zustand     | Firebase         | `:3000`      |
| **Mobile**  | `tulpar-mfb` | Flutter + Riverpod 3 + GoRouter + Dio                         | Backend REST/JWT | —            |
| **Mobile**  | `tulpar-mff` | Flutter + Riverpod 3 + GoRouter + Firebase Auth/Firestore/FCM | Firebase         | —            |
| **Mobile**  | `tulpar-mrb` | Expo (RN) + Expo Router + Fastify 5 + Prisma 7 Monorepo       | Monorepo API     | `:3001`      |
| **Mobile**  | `tulpar-mrf` | Expo (RN) + Expo Router + RN Firebase + Cloud Functions v2    | Firebase         | —            |

---

### CLI Commands & Options

```bash
create-tulpar [project-name] [options]
create-tulpar list
create-tulpar doctor
```

| Option                    | Description                                                                             | Default     |
| :------------------------ | :-------------------------------------------------------------------------------------- | :---------- |
| `-t, --template <ids...>` | Single template or comma/space-separated combination (`tulpar-bg,tulpar-fb,tulpar-mfb`) | Interactive |
| `-m, --mode <mode>`       | Setup mode: `single` or `fullstack`                                                     | Interactive |
| `--ref <branch-or-tag>`   | Git branch or tag to fetch from GitHub                                                  | `main`      |
| `--org <org>`             | Organization/owner prefix used for Go `go.mod` module paths                             | `zzafergok` |
| `--source-dir <path>`     | Copy templates from a local directory instead of GitHub (offline / testing)             | —           |
| `--no-env`                | Skip `.env` / `.env.local` generation and secret/URL wiring                             | Enabled     |
| `--no-git`                | Skip running `git init` in the created project                                          | Enabled     |
| `-y, --yes`               | Run non-interactively using defaults when `project-name` is omitted                     | `false`     |

### Versioning Roadmap

- Currently, all templates pull the latest `main` branch (`--ref main`).
- In an upcoming release, all `tulpar-*` repositories will adopt Git tag/release versioning (`v1.0.0`, etc.), enabling stable version pinning directly via `--ref v1.0.0`.

---

## 🇹🇷 Türkçe

[↑ Back to Top / Başa Dön](#create-tulpar) &nbsp;·&nbsp; [🌍 English](#-english)

### `create-tulpar` Nedir?

`create-tulpar`, **TULPAR** ekosistemindeki üretime hazır **Backend, Web ve Mobil** şablonlarını tek bir komuttan başlatan resmi CLI aracıdır. Şablon kodlarını npm paketi içinde kopyalamak yerine doğrudan `zzafergok/tulpar-*` GitHub repolarını referans alır; geçmişi (`.git`) temizlenmiş şekilde indirir, proje dosyalarını adınıze göre uyarlar, `.env` gizli anahtarlarını üretir ve full-stack seçimlerde istemcileri otomatik olarak seçtiğiniz backend portuna bağlar.

### Önkoşullar

- **Node.js `>= 20.0.0`** (yalnızca CLI'ı çalıştırmak için gerekir)
- **Git** (opsiyonel, proje kökünde `git init` çalıştırmak için)
- Kullanacağınız yığına göre `docker`, `pnpm`, `go`, `uv`, `cargo`, `flutter` vb. araçlar — sisteminizde hangilerinin kurulu olduğunu görmek için:

```bash
npx create-tulpar doctor
```

---

### Hızlı Başlangıç

```bash
# 1. İnteraktif Kurulum Sihirbazı (Tekli veya Full-Stack seçimi)
npx create-tulpar

# 2. Tekli proje oluşturma
npx create-tulpar my-api --template tulpar-br

# 3. Full-Stack kombinasyon oluşturma (Go API + Next.js Web + Flutter Mobil)
npx create-tulpar my-platform --template tulpar-bg,tulpar-fb,tulpar-mfb

# 4. Alternatif paket yöneticileri
pnpm create tulpar
npm create tulpar@latest
```

---

### Adım Adım Nasıl Kullanılır?

#### Adım 1 — Kurulum Modunu Seçin

`npx create-tulpar` çalıştırıldığında sihirbaz sizden mod seçmenizi ister:

1. **Tekli Şablon:** Seçtiğiniz tek bir şablonu doğrudan `./<proje-adi>` klasörüne kurar.
2. **Full-Stack Kombinasyon (Çoklu):** En fazla bir **Backend**, bir **Web** ve bir **Mobil** şablonunu `./<proje-adi>/apps/{api,web,mobile}` yapısında bir araya getirir ve birbirine bağlar.

#### Adım 2 — Altyapı ve Şablonları Belirleyin

- **Tekli Modda:** Katman (`Backend`, `Web`, `Mobil`) ve ardından şablonu seçersiniz.
- **Full-Stack Modda:** Önce ekosistem altyapısı seçilir:
  - **PostgreSQL REST Backend + İstemciler:** Bir backend (`tulpar-bn`, `tulpar-bg`, `tulpar-bp` veya `tulpar-br`) seçip yanına `tulpar-fb` (Next.js BFF) ve/veya `tulpar-mfb` (Flutter REST) ya da `tulpar-mrb` (Expo Monorepo) ekleyebilirsiniz.
  - **Firebase Ekosistemi:** `tulpar-ff` (Next.js Firebase) ile `tulpar-mff` (Flutter Firebase) veya `tulpar-mrf` (Expo Firebase) şablonlarını birleştirebilirsiniz.

#### Adım 3 — Otomatik Proje Uyarlama (Hydration) ve `.env` Bağlantısı

İndirme tamamlandıktan sonra `create-tulpar` seçtiğiniz yığına göre şu düzenlemeleri otomatik uygular:

| Yığın                     | Şablonlar                                                         | Otomatik Güncellenen Alanlar                                                                           |
| :------------------------ | :---------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------- |
| **Node / Next.js / Expo** | `tulpar-bn`, `tulpar-fb`, `tulpar-ff`, `tulpar-mrb`, `tulpar-mrf` | Kök `package.json` `"name"` alanı                                                                      |
| **Go**                    | `tulpar-bg`                                                       | `go.mod` modül yolu (`github.com/<org>/<ad>`) ve tüm `.go` dosyalarındaki dahili importlar             |
| **Python**                | `tulpar-bp`                                                       | `pyproject.toml` içindeki `name` alanı                                                                 |
| **Rust**                  | `tulpar-br`                                                       | `config/base.toml` içindeki `[app] name` ve `[jwt] issuer` değerleri                                   |
| **Flutter**               | `tulpar-mfb`, `tulpar-mff`                                        | `pubspec.yaml` `name` alanı (`snake_case`) ve `lib/` + `test/` içindeki `package:.../` Dart importları |

Ortam değişkenleri tarafında (`--no-env` verilmediği sürece):

- `.env.example` dosyasından `.env` (Next.js için `.env.local`) oluşturulur.
- Placeholder `JWT_*SECRET` / `CRON_SECRET` / `APP__JWT__*SECRET` alanlarına 64 karakterli kriptografik rastgele secret atanır.
- **Full-Stack Modda Otomatik Bağlantı:**
  - `tulpar-fb` (`.env.local`): `BACKEND_API_URL=http://localhost:<BACKEND_PORT>/api/v1` ve `/auth/*` path'leri aktifleştirilir, demo auth (`ALLOW_DEMO_AUTH=false`) kapatılır.
  - `tulpar-mfb` (`.env`): `USE_REST_AUTH=true` ve `API_BASE_URL=http://localhost:<BACKEND_PORT>/api/v1` tanımlanır.
  - Backend `.env`: Web seçildiyse `CORS_ORIGINS` içine `http://localhost:3000` eklenir.

#### Adım 4 — Oluşan Klasör Yapısı (Full-Stack Modu)

```text
my-platform/
├── apps/
│   ├── api/            # Seçilen backend (tulpar-bg / tulpar-br / tulpar-bp / tulpar-bn)
│   ├── web/            # Seçilen web (tulpar-fb / tulpar-ff)
│   └── mobile/         # Seçilen mobil (tulpar-mfb / tulpar-mff / tulpar-mrb / tulpar-mrf)
├── .gitignore
└── README.md           # Portlar, geliştirme komutları ve otomatik bağlantı özeti
```

---

### Desteklenen Tüm Şablonlar (`create-tulpar list`)

| Kategori    | ID           | Teknoloji                                                     | Auth / Veritabanı | Varsayılan Port |
| :---------- | :----------- | :------------------------------------------------------------ | :---------------- | :-------------- |
| **Backend** | `tulpar-bn`  | Node.js + Fastify 5 + Drizzle + Zod + BullMQ                  | PostgreSQL + JWT  | `:3001`         |
| **Backend** | `tulpar-bg`  | Go + chi v5 + `oapi-codegen` + `sqlc` + River                 | PostgreSQL + JWT  | `:8080`         |
| **Backend** | `tulpar-bp`  | Python 3.14 + FastAPI + async SQLAlchemy 2.0 + Taskiq         | PostgreSQL + JWT  | `:8000`         |
| **Backend** | `tulpar-br`  | Rust (2024) + Axum 0.8 + SQLx + Tokio + Apalis                | PostgreSQL + JWT  | `:3002`         |
| **Web**     | `tulpar-fb`  | Next.js 16 + React 19 + React Query + Zustand + BFF Proxy     | Backend REST      | `:3000`         |
| **Web**     | `tulpar-ff`  | Next.js 16 + React 19 + Firebase Auth/Firestore + Zustand     | Firebase          | `:3000`         |
| **Mobil**   | `tulpar-mfb` | Flutter + Riverpod 3 + GoRouter + Dio                         | Backend REST/JWT  | —               |
| **Mobil**   | `tulpar-mff` | Flutter + Riverpod 3 + GoRouter + Firebase Auth/Firestore/FCM | Firebase          | —               |
| **Mobil**   | `tulpar-mrb` | Expo (RN) + Expo Router + Fastify 5 + Prisma 7 Monorepo       | Monorepo API      | `:3001`         |
| **Mobil**   | `tulpar-mrf` | Expo (RN) + Expo Router + RN Firebase + Cloud Functions v2    | Firebase          | —               |

---

### Komutlar ve Parametreler

```bash
create-tulpar [proje-adi] [opsiyonlar]
create-tulpar list
create-tulpar doctor
```

| Parametre                 | Açıklama                                                                           | Varsayılan  |
| :------------------------ | :--------------------------------------------------------------------------------- | :---------- |
| `-t, --template <ids...>` | Tekli şablon veya virgülle ayrılmış çoklu seçim (`tulpar-bg,tulpar-fb,tulpar-mfb`) | İnteraktif  |
| `-m, --mode <mode>`       | Kurulum modu: `single` veya `fullstack`                                            | İnteraktif  |
| `--ref <branch-or-tag>`   | GitHub üzerinden çekilecek dal veya etiket adı                                     | `main`      |
| `--org <org>`             | Go `go.mod` modül yolu için organizasyon/kullanıcı öneki                           | `zzafergok` |
| `--source-dir <path>`     | GitHub yerine yerel şablon klasöründen kopyala (çevrimdışı / test)                 | —           |
| `--no-env`                | `.env` / `.env.local` ve rastgele secret üretimini atla                            | Aktif       |
| `--no-git`                | Proje kökünde `git init` çalıştırma                                                | Aktif       |
| `-y, --yes`               | Etkileşimsiz modda çalıştır                                                        | `false`     |

### Sürümleme (Roadmap)

- Şu anda tüm şablonlar varsayılan olarak `main` dalının en güncel halini (`--ref main`) çeker.
- İleriki sürümlerde tüm `tulpar-*` repolarında Git tag/release yapısına geçilecek; böylece CLI üzerinden kararlı sürüm sabitleme (`--ref v1.0.0`) desteklenecektir.

---

### Local Development / Yerel Geliştirme

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm build
```

### License / Lisans

[MIT](LICENSE)
