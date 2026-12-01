# Image pack

All files are original, generated vector art. No third-party licensing or attribution is needed.
Copy this folder to `frontend/public/images/` (plus `favicon.ico` and `favicon.svg` into `frontend/public/`).

## Palette used (add to `tokens.css` if it fits your brand)
| Token | Hex |
|---|---|
| ink | #101C33 |
| deep | #1B2B4B |
| navy | #27406B |
| teal | #2A9D8F |
| teal-light | #7FD1C7 |
| saffron (accent) | #F2A541 |
| coral (danger/warm) | #E76F51 |
| mist (surface) | #EAF1F5 |

## Folders
| Folder | Contents | Use |
|---|---|---|
| `hero/` | `home` (campus with clock tower), `library`, `gym` (sports centre), `auditorium` (lecture hall with screen), `facilities` (labs and teaching blocks) at 640/1280/1920 px (`.webp` + `.jpg`, plus `.svg` master); `login-brand` at 600/1200 px (portrait) | Page hero banners, login brand panel |
| `placeholders/` | `library`, `gym`, `auditorium`, `facility`, `lab`, `classroom`, `study-room`, `generic` at 400/800 px (`.webp` + `.svg`) | Fallback when an asset has no photo or the image fails |
| `empty-states/` | `no-results`, `no-bookings`, `no-assets`, `no-users`, `no-access`, `error`, `success` (`.svg`) | `EmptyState.tsx`, error and success screens. `success.svg` has a self-drawing checkmark |
| `patterns/` | `dots`, `grid`, `stripes`, `waves` (`.svg`) | Seamless tiles and section dividers |
| `brand/` | university crest `logo-mark` (svg/png), `logo-full-light/dark` (svg, reads "University Assets"), `apple-touch-icon.png` | Navbar, login, favicon |
| `og/` | `og-image.jpg` | Social share preview (1200x630) |

## Usage

Responsive hero:
```tsx
<picture>
  <source type="image/webp"
    srcSet="/images/hero/library-hero-640.webp 640w, /images/hero/library-hero-1280.webp 1280w, /images/hero/library-hero-1920.webp 1920w"
    sizes="100vw" />
  <img src="/images/hero/library-hero-1280.jpg" alt="" width="1600" height="900"
       fetchPriority="high" style={{ aspectRatio: "16 / 9", objectFit: "cover" }} />
</picture>
```

Asset photo with fallback (map by asset type):
```tsx
const FALLBACK = {
  library: "/images/placeholders/library-800.webp",
  gym: "/images/placeholders/gym-800.webp",
  auditorium: "/images/placeholders/auditorium-800.webp",
  facility: "/images/placeholders/facility-800.webp",
  lab: "/images/placeholders/lab-800.webp",
  classroom: "/images/placeholders/classroom-800.webp",
  "study-room": "/images/placeholders/study-room-800.webp",
} as const;

<img src={asset.photoUrl ?? FALLBACK[asset.domain] ?? "/images/placeholders/generic-800.webp"}
     onError={(e) => { e.currentTarget.src = "/images/placeholders/generic-800.webp"; }}
     alt={asset.name} loading="lazy" width={800} height={600} />
```

Pattern as background: `background-image: url("/images/patterns/dots.svg");`

In `index.html`:
```html
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="apple-touch-icon" href="/images/brand/apple-touch-icon.png" />
<meta property="og:image" content="/images/og/og-image.jpg" />
```

## Notes
- Heroes keep the busiest detail on the right so headline text sits clearly on the left. Add a gradient overlay (`linear-gradient(90deg, rgba(16,28,51,.75), transparent 60%)`) for text contrast.
- Hero images are decorative: use `alt=""`.
- The logo is a placeholder crest. Replace `brand/` and the favicon with your university's official logo and colours when you have them (check brand guidelines before using any official crest).
- These are illustrations, not photographs. To mix in real photos later, keep the same folder names and filenames.
