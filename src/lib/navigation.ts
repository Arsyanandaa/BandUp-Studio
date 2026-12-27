import { Href, router } from "expo-router";

// Pindah layar sambil membuang riwayat, biar tombol back tidak balik ke onboarding / login
export function resetTo(href: Href) {
  if (router.canDismiss()) router.dismissAll();
  router.replace(href);
}
