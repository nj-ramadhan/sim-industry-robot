# Simulasi Lini Press Manufaktur Solderless Terminal (React + Vite + Vercel)

Aplikasi Digital Twin interaktif untuk membandingkan metode transfer material **micro solderless terminal** (Ring M3, Spade/Fork, Pin/Ferrule) pada lini produksi 3 mesin stamping press (`Press 01 Blanking`, `Press 02 Forming`, `Press 03 Cutoff`) menggunakan:

- **Universal Robots UR3e (Cobot 3 kg, Reach 500 mm)** — Kompak untuk die sempit, namun butuh *7th-axis linear rail* untuk menjangkau 3 mesin press dalam satu lini.
- **Cobot Yaskawa HC10 / HC10 (Cobot 10 kg, Reach 1.200 mm)** — Mampu menjangkau 3 mesin press sekaligus tanpa linear rail dan kuat menopang Dual-Vacuum Manifold.
- **Delta Yaskawa MPP3S (4-Axis Overhead Parallel, 9.5G)** — Kecepatan tertinggi untuk *parallel take-out* dari press ke conveyor, dengan syarat pagar pengaman penuh (*fenced high-speed*).

## Variasi Metode Gripper & Suction (EOAT) untuk Micro-Terminal
1. **Micro Vacuum Suction (Venturi Ø2.5 mm + Blow-off)**
2. **Pneumatic Micro Parallel Gripper (2-Jaw)**
3. **Electric Servo Micro-Gripper (Force-Controlled)**
4. **Dual-Tip Micro Vacuum Manifold (2× Pick)**
5. **Micro Electromagnetic Gripper** (otomatis mendeteksi inkompatibilitas pada tembaga/kuningan non-ferrous vs Nickel-Clad Steel)

## Menjalankan Secara Lokal
```bash
npm install
npm run dev
```

## Deploy ke Vercel
Proyek ini sudah dilengkapi `vercel.json` dan `vite.config.ts` siap deploy:
1. Push folder proyek ke GitHub/GitLab/Bitbucket, lalu impor di [Vercel Dashboard](https://vercel.com/new) (Framework Preset: **Vite**).
2. Atau deploy langsung via Vercel CLI:
```bash
npm install -g vercel
vercel --prod
```
