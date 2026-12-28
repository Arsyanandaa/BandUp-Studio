# Checklist Haptics, APK Tes, dan Notifikasi (Min 27 – Sen 28)

Dokumen ini merangkum pengerjaan bagian **Al** untuk **Min 27** (**Haptics, APK tes**) dan **Sen 28** (**Notifikasi**).

## 1. Haptics (Min 27)
- Helper terpusat & aman untuk web/native: `src/lib/haptics.ts`
  - Guard `Platform.OS === "ios" || Platform.OS === "android"` agar tidak error di web.
  - Preferensi ON/OFF tersimpan di `SecureStore` (`haptics-enabled`), dimuat saat app start di `src/app/_layout.tsx`.
  - Pola tersedia: `tapHaptic` (Light), `mediumHaptic`, `heavyHaptic`, `selectionHaptic`, `successHaptic`, `warningHaptic`, `errorHaptic`.
- Pemanggilan `Haptics.*` langsung di `src/components/home/animations.tsx`, `src/app/streak.tsx`, dan `src/app/(tabs)/afsar.tsx` sudah dirapikan ke helper aman.
- Panel uji interaktif tersedia di menu **Profil → Notifikasi & Haptics** (`/notifications`).

## 2. Build APK Tes (Min 27)
Konfigurasi `eas.json` profil `preview` sudah diubah agar menghasilkan **file `.apk`** (bukan `.aab`):

```json
"preview": {
  "distribution": "internal",
  "android": {
    "buildType": "apk"
  }
}
```

Langkah menjalankan build APK tes:

```bash
# 1. Pastikan sudah login ke akun EAS tim (arsyanandaas-team)
npx eas-cli@latest whoami
npx eas-cli@latest login

# 2. Jalankan build APK tes (Android)
npx eas-cli@latest build --platform android --profile preview
```

> Catatan: pastikan environment variable `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, dan (jika backend Laravel sudah siap) `EXPO_PUBLIC_API_URL` sudah terdaftar di EAS Environment Variables / `.env` saat build cloud.

## 3. Notifikasi (Sen 28)
- Service `src/lib/notify.ts` sudah diperbaiki & diperluas:
  - Guard web untuk `setNotificationHandler` dan `SecureStore`.
  - Channel Android `default` dan `daily-reminder` dengan pola getar & warna aksen `#8B93FF`.
  - Fitur uji: **Kirim Notif Sekarang**, **10 Detik Lagi**, **Notif Streak**, **Pengingat Harian** (pilihan jam/menit, preset cepat, fokus skill Reading/Listening/Writing/Speaking), **Expo Push Token**, serta **Jadwal Aktif** (hapus per item / batalkan semua).
- Bug routing tap notifikasi di `src/app/_layout.tsx` (`NotificationRouter`) sudah diperbaiki:
  - Mengembalikan pengecekan `handled.current === key` agar tidak membuka halaman dua kali.
  - Memisahkan `NativeNotificationRouter` sehingga tidak melanggar aturan React Hooks di web.
- Tampilan `/notifications`, `/daily-reminder`, dan `/notification-detail` sudah disamakan dengan tema gelap BandUp-Studio.

## 4. Checklist Pengujian di APK Android Fisik
- [ ] Buka **Profil → Notifikasi & Haptics**, izinkan notifikasi saat popup sistem muncul.
- [ ] Uji semua tombol getar (**Light, Medium, Heavy, Selection, Success, Warning, Error**), lalu coba matikan & nyalakan switch Haptics.
- [ ] Tekan **Kirim Notif Sekarang** — banner muncul di atas layar.
- [ ] Tekan **10 Detik Lagi**, langsung minimize aplikasi — notifikasi muncul dan saat diketuk membuka `/notification-detail`.
- [ ] Buka **Pengingat Harian**, atur 2 menit ke depan + pilih skill, cek masuk ke daftar **Jadwal Aktif**, lalu pastikan notifikasi muncul & dapat dibatalkan.
- [ ] Tekan **Ambil Push Token** — pastikan muncul `ExponentPushToken[...]` (butuh Firebase `google-services.json` aktif di APK dev/preview).
