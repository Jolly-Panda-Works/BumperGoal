# Bumper Goal

Independent car-themed variant of FlickKick. Cars replace player pieces; the football and turn-based rules remain.

## 3D arena

The React game host mounts a full-viewport Three.js WebGL 2 scene with a fixed oblique perspective camera. The score HUD floats over the arena instead of taking a separate row. Vivid green checkerboard grass, electric-blue canals and roofs, bright red team accents, gold trim, and low-poly trees provide the cartoon tournament style. Neutral white lighting and direct sRGB output preserve saturated colors; higher render resolution and anisotropic filtering keep field markings and textures crisp. Imported cars use toon materials. Static scenery is batched by material to reduce draw calls on phones. The camera presents a horizontal pitch on every device, fits the complete arena, and reverses the board for online players on the opposite side. Cars use the supplied 3D meshes, the ball rolls as a sphere, and both goals have raised frames and mesh nets. Lighting and shadows show their height above the grass.

The deterministic 2D physics is mirrored by the browser and server (SIM_VERSION 7). Pointer rays intersect the pitch plane before conversion into shot coordinates, so slingshot aiming matches the perspective view. Colored rings show the active team. Speed- and acceleration-sensitive twin tire tracks fade over 12 seconds. After a non-final goal, the kickoff restores every car position and heading, resets ball rotation and aiming, and clears tire tracks after the goal pause. Cars use 1.42 × 0.90 rounded rectangle colliders, with the same physical heading as their models. Heading is retained between turns and recorded in playback. All bodies use continuous and predictive collision detection, with stiffer contacts to prevent fast balls entering car bodies. The goals sit at ±8.7 units, 1.2 units farther back at each end; the 17.4-unit pitch provides extra space behind the original car formations. The physics geometry, server configuration and shared determinism vectors use these same dimensions.

## Collision feedback

Recorded impacts produce contact-point bursts: gold sparks for car collisions, cyan flashes for the ball, and orange sparks/dust for walls. Cars get a short chassis recoil and suspension compression; stronger hits add a brief camera impulse, layered impact sound and supported device vibration. Camera displacement is restored after rendering, so aiming and authoritative physics remain unchanged.

Effects are pooled (at most ten bursts on high graphics, four on low), short-lived, and cleared at kickoff. Reduced-motion settings disable particles, chassis recoil and camera shake; sound and vibration retain their own settings.

## Complete game sections

The full game is enabled by default. Main navigation exposes Home, Shop, League, Assets and Profile. League shows real level progress, arena unlocks, entry fees and prizes, plus links to rankings, level rewards and match history. Global competition uses the existing game server; local development retains the existing bot league simulation.

Shop handles purchases. Assets lists only owned/free teams, balls, avatars, formations and trails, with persistent equipment selection. Profile, settings, rewards and history use the existing profile and server integrations. `VITE_GAME_VARIANT=rakhtkan` is an opt-in legacy compact mode.

Bumper Goal runs in landscape on desktop and phones. In portrait, the game displays a rotate-device prompt. The PWA and Android app request landscape orientation.

## Car assets

Red Cicada cars form the left team; matching police Cruisers form the right team. The Carrier is also included as an exported asset. Source FBX meshes and texture atlases are in `art-source/cars/`. The Unity materials are rebuilt as browser PBR materials using their diffuse texture atlases. The web models use embedded 1024-pixel textures and normalized 1.42-unit car lengths.

Regenerate the browser models with Blender 3+:

```sh
blender -b --python tools/export-cars-glb.py
```

The earlier PNG sprite exporter remains available as `tools/render-cars.py`; the active match uses the GLB models.

## Validation

`apps/web/test/arena3dProjection.test.ts` covers slingshot direction and power for both board orientations. `apps/web/e2e/arena3d.spec.ts` checks model loading and complete shots on desktop and phone viewports. The existing pointer-based browser helpers use the perspective camera projection.

Run with `pnpm install` then `pnpm dev`. GitHub: Jolly-Panda-Works/BumperGoal.

## Car catalog

The original catalog entries are Cicada (free), Cruiser (free), and Carrier (400 coins). Their stable legacy IDs remain team_volt, team_coral, and team_ocean. Each entry declares its actual carModel; preview images, profile icons, and in-match GLBs resolve the same model. Retired national/club entries are removed. Legacy purchases and selections map through the shared team-aliases.json file on both client and server, preserving ownership without changing currency balances.

The supplied Super Cars Pack provides fifteen textured cars (super-car-01 through super-car-15). The source FBX files and base color atlases are under `art-source/super-cars`. Run `blender -b --python-exit-code 1 --python tools/export-super-cars.py` to rebuild the normalized GLBs, shop previews, and overhead sprites. Each GLB has four named wheels for the existing drive effects.

## Three-car matches

Each team fields exactly three cars (six cars and one ball per match). All twenty formation IDs retain their prices and ownership, with unique three-position tactical layouts. Formation previews scale to the pitch bounds so deep defenders stay visible.

## Forward driving and steering

The model nose, aim arrow, and launch impulse share one heading. Each 60 Hz physics tick applies directional tire grip to lateral velocity, preserving the longitudinal component while reducing sideways sliding after collisions. The same grip configuration and calls run in the browser and Go server (SIM_VERSION 7); recorded playback retains the physical heading.


## بازطراحی رابط BumperGoal — طرح پیشنهادی برای تأیید

مرجع بصری: [Botworld Adventure در Game UI Database](https://www.gameuidatabase.com/gameData.php?id=1296)

در تصاویر مرجع، محیط سه‌بعدی کم‌پلی با رنگ‌های روشن و سایه‌های مشخص دیده می‌شود. منوها و تنظیمات روی زمینهٔ سرمه‌ای تا آبی قرار دارند، انتخاب‌های اصلی زردند و افکت پاداش با نور عمودی فیروزه‌ای روی آیتم متمرکز می‌شود. برای BumperGoal، محیط پیشنهادی استادیوم آفتابی با چمن سبز، سکوهای ماسه‌ای، سقف آبی و خودروهای خود بازی است.

### رنگ، نور و اجزا

- زمینهٔ پنل `#101F46` تا `#154E93`، سطح کارت `#17396A`، متن روشن `#F3F8FF` و متن فرعی `#B7CCE7`.
- اقدام اصلی `#FFD45A` با متن تیرهٔ `#17243C`، انتخاب و تمرکز `#51E3F8`، تأیید `#76DEA0` و خطا `#FF8180`. رنگ تیم‌ها همراه نام یا نشان تیم نمایش داده شود.
- نور گرم از بالا-چپ، سایهٔ آبی نرم زیر خودرو، لبهٔ روشن روی بدنه و لکه‌های سایه روی سکوها. چمن مات و خطوط زمین روشن. در پاداش نور فیروزه‌ای پشت آیتم محدود شود تا متن و دکمه خوانا بمانند.
- کارت با گوشهٔ گرد ۱۲ پیکسل و یک لبهٔ روشن ملایم. اعداد امتیاز درشت و هم‌عرض، متن فارسی با قلم خوانا، دکمه‌ها حداقل ۴۴×۴۴ پیکسل CSS و فاصلهٔ پایه ۸ پیکسل.

### خانه

هدر باریک برای پروفایل، موجودی و تنظیمات. دو سوم صفحه نمای سه‌بعدی استادیوم و یک خودروی شاخص. ستون سمت آغاز شامل «بازی آنلاین»، «تمرین» و «دونفره» است. جایزهٔ روزانه کنار ناوبری پایین جا می‌گیرد. ناوبری موجود خانه، فروشگاه، لیگ، دارایی‌ها و پروفایل حفظ می‌شود.

### انتخاب زمین و لیگ

زمین انتخاب‌شده در نمای سه‌بعدی، با کارت جزئیات شامل شرط سطح، ورودی، جایزه و هدف گل. کارت‌های مجاور از لبه دیده می‌شوند و با فلش یا کشیدن حرکت می‌کنند. در حالت قفل، شرط بازشدن جایگزین ورود می‌شود. در لیگ، پیشرفت سطح بالای مسیر زمین‌ها و دسترسی به رتبه‌بندی، تاریخچه و پاداش سطح زیر آن قرار می‌گیرد.

### آماده‌سازی و جست‌وجو

تمرین با انتخاب سختی و پیش‌نمایش خودرو. دونفره با دو کارت روبه‌روی هم و انتخاب مستقل خودرو. جست‌وجوی آنلاین با دو کارت ثابت پیرامون VS، وضعیت جست‌وجو زیر آن و لغو در گوشه. در مسابقهٔ ربات، برچسب ربات روی کارت، HUD و نتیجه دیده می‌شود.

### زمین مسابقه

دوربین مایل و میدان کامل افقی. HUD شناور در بالا با امتیاز در مرکز، نام و آواتار در طرفین و زمان نوبت کنار بازیکن فعال. سه خودرو برای هر طرف، توپ و هر دو دروازه در قاب. جهت هدف‌گیری و حلقهٔ نوبت خوانا روی چمن، کنترل‌های مکث و چیدمان در حاشیهٔ پایین. راهنمای آموزش از لبه نمایش داده می‌شود و هنگام شوت فضای دید آزاد است.

### نتیجه و پاداش

نتیجه بالای پنل، امتیاز دو طرف در مرکز و سکه و XP در رسید مجزا، با تفکیک تمرین و آنلاین مطابق قواعد بازی. «بازی دوباره» زرد و «بازگشت» آبی. نمایش دریافت روزانه و ارتقای سطح با پرتو فیروزه‌ای متمرکز روی یک جایزه و خلاصهٔ قابل رد کردن.

### فروشگاه و دارایی‌ها

فهرست کارت‌ها در سمت آغاز و پیش‌نمایش بزرگ آیتم در سمت مقابل. تب و عنوان ثابت، اسکرول فقط در شبکه. دسته‌های خودرو، توپ، آواتار، آرایش و رد حرکت به‌همراه دسته‌های موجود فروشگاه. خرید و تجهیز با برچسب‌های روشن و نشان متنی برای مالکیت، تجهیز و قفل. تأیید خرید مبلغ و موجودی پس از خرید را پیش از اقدام نشان می‌دهد.

### پروفایل، تنظیمات و تاریخچه

نمای خودرو و آواتار کنار مشخصات، سطح و نوار XP. تاریخچه در ردیف‌های فشرده با نتیجهٔ متنی و جزئیات قابل باز کردن. تنظیمات در پنل آبی یک‌دست، دسته‌ها در یک ستون و کنترل‌ها در ستون دیگر، زرد برای انتخاب فعال. صفحهٔ رتبه‌بندی جایگاه بازیکن را در پایین ثابت نگه می‌دارد.

### شروع و وضعیت‌های سیستمی

بارگذاری با نشان بازی و شیب آبی، سپس ورود یا آموزش طبق مسیر فعلی. قطع اتصال با پنل کوچک و تلاش دوباره، خروج از مسابقه با تأیید و دکمهٔ بازگشت واضح. وضعیت خالی و خطا پیام ساده و اقدام مرتبط دارند. پیام چرخاندن دستگاه در حالت عمودی نمایش داده می‌شود.

### انطباق و معیار تأیید

- قاب مرجع ۸۵۲×۳۹۳ و بررسی در ۷۴۰×۳۶۰ و ۱۲۸۰×۷۲۰. در قاب کوچک، جزئیات جانبی به پنل بازشونده منتقل می‌شوند و دکمه‌های اصلی، امتیاز و زمین در دید می‌مانند.
- راست‌چین فارسی و عربی و چپ‌چین انگلیسی. چیدمان منو مطابق زبان تغییر می‌کند و موقعیت فیزیکی تیم‌ها تابع دوربین مسابقه است. محدودهٔ امن دستگاه برای هدر و کنترل‌ها رعایت می‌شود.
- کنتراست متن عادی حداقل ۴٫۵ به ۱. کاهش حرکت، پرتو و لرزش تزئینی را به تأکید ثابت تبدیل می‌کند. فوکوس صفحه‌کلید کنار وضعیت لمس تعریف شود.
- برای تأیید، خوانایی دکمهٔ اصلی در خانه، مقایسهٔ ورودی و جایزه در لیگ، دید هم‌زمان دو دروازه و تفکیک امتیاز و پاداش در نتیجه بررسی شود.

این بخش جهت بصری پیشنهادی را ثبت می‌کند. اجرای بازی پس از تأیید طرح آغاز می‌شود.



### نسخهٔ دوم — بازبینی رندر اختصاصی

نمای شماتیک قبلی با شش شیت رندر اختصاصی در گالری BumperGoal-UI-Review.html جایگزین شد. شیت‌ها خانه، انتخاب زمین، مسابقه، نتیجه، فروشگاه، دارایی‌ها، پروفایل، لیگ، ورود، آموزش، حریف‌یابی، تمرین، بازی دونفره، تاریخچه، تنظیمات، پاداش، کیف پول و پنل‌های تأیید و وضعیت سیستم را پوشش می‌دهند. شیت مسابقهٔ اصلاح‌شده مرجع HUD نوبتی و نشانه‌گیری کشیدنی است.

قاب‌ پنل، آیکون، دکمه، HUD، نشان وضعیت، خودرو و تصویر آیتم باید رندر اختصاصی داشته باشند. در مرحلهٔ تولید هنری، قاب‌های مقیاس‌پذیر با برش ۹تکه، آیکون‌های شفاف، حالت‌های عادی/فشرده/فوکوس/غیرفعال و تصویرهای پس‌زمینه به لایه‌های جدا صادر شوند. نام، امتیاز، قیمت و محتوای پنل از دادهٔ زنده روی رندر نمایش داده شوند و برای فارسی و انگلیسی جا داشته باشند.

شیت‌ها برای تأیید هنری‌اند. اعداد، نام‌های نمونه و کنترل‌های تصویر تولیدی، داده یا مکانیک بازی را تعریف نمی‌کنند. قیمت‌ها و ارز بازی از کاتالوگ فعلی خوانده می‌شوند. اجرای طرح بعد از تأیید آغاز می‌شود.
