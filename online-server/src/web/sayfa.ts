// Girişsiz web sayfaları (Play Console'a verilecek herkese açık adresler):
//   GET  /gizlilik            → Gizlilik Politikası (mobile/store/GIZLILIK.md; TR + EN)
//   GET  /kosullar            → Kullanım Koşulları (mobile/store/KOSULLAR.md; TR + EN)
//   GET  /hesap-sil?dil=      → hesap silme: uygulama içinden nasıl silinir + uygulamaya erişemeyenler için istek formu (6 dil)
//   POST /hesap-sil/istek     → form (urlencoded ya da JSON) → YonetimDO kuyruğu (IP başına ve genel günlük sınır)
//   POST /hesap-sil/google    → Google Identity Services kimlik belirteci (sunucuda src/google.ts) → onay sayfası
//   POST /hesap-sil/google/onay → kısa ömürlü silme bileti + onay kutusu → HesapDO hesapSil (uygulama içi silmeyle aynı)
// Sayfalar düz HTML'dir; yalnız /hesap-sil, `HESAP_SIL_GOOGLE_CLIENT_ID` tanımlıysa GIS betiğini yükler (CSP asgari).

import { GIZLILIK_MD, KOSULLAR_MD } from "./belgeler.ts";

export const WEB_DILLERI = ["tr", "en", "es", "pt", "ar", "ru"] as const;
export type WebDil = (typeof WEB_DILLERI)[number];

export function kacir(m: string): string {
  return m.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function satirIci(m: string): string {
  return kacir(m)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

/** Küçük Markdown çevirici: başlık (#, ##), madde (-), yatay çizgi (---), paragraf; HTML yorumları atılır. */
export function mdHtml(md: string): string {
  const temiz = md.replace(/<!--[\s\S]*?-->/g, "");
  const cikti: string[] = [];
  let liste = false;
  const listeKapat = () => {
    if (liste) cikti.push("</ul>");
    liste = false;
  };
  for (const ham of temiz.split("\n")) {
    const s = ham.trimEnd();
    if (!s.trim()) {
      listeKapat();
      continue;
    }
    const b = /^(#{1,3})\s+(.*)$/.exec(s);
    if (b) {
      listeKapat();
      const n = b[1]!.length;
      cikti.push(`<h${n}>${satirIci(b[2]!)}</h${n}>`);
    } else if (/^---+$/.test(s.trim())) {
      listeKapat();
      cikti.push("<hr>");
    } else if (/^\s*-\s+/.test(s)) {
      if (!liste) cikti.push("<ul>");
      liste = true;
      cikti.push(`<li>${satirIci(s.replace(/^\s*-\s+/, ""))}</li>`);
    } else {
      listeKapat();
      cikti.push(`<p>${satirIci(s)}</p>`);
    }
  }
  listeKapat();
  return cikti.join("\n");
}

const STIL = `:root{color-scheme:light dark;--z:#f6f1e7;--y:#2a2118;--v:#8a5a2b;--k:#e3d8c4}
@media (prefers-color-scheme:dark){:root{--z:#1b1712;--y:#eee3d0;--v:#d29a5c;--k:#3a3127}}
body{margin:0;background:var(--z);color:var(--y);font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:760px;margin:0 auto;padding:16px}
h1{font-size:1.5rem}h2{font-size:1.15rem;margin-top:1.6em}a{color:var(--v)}
nav{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}nav a{padding:10px 12px;min-height:24px;border:1px solid var(--k);border-radius:8px;text-decoration:none}
label{display:block;margin-top:12px;font-weight:600}input,textarea{width:100%;box-sizing:border-box;padding:12px;font:inherit;border:1px solid var(--k);border-radius:8px;background:transparent;color:inherit}
textarea{min-height:90px}button{margin-top:16px;padding:12px 18px;min-height:44px;font:inherit;border:0;border-radius:8px;background:var(--v);color:#fff}
.gizli{position:absolute;left:-9999px}.kucuk{font-size:.9rem;opacity:.85}code{font-size:.95em}`;

export const WEB_CSP = "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";
/** GIS (Google ile giriş düğmesi) için gereken asgari kaynaklar: yalnız /hesap-sil sayfasında. */
export const GIS_KAYNAK = "https://accounts.google.com/gsi/";
export const WEB_CSP_GIS = `default-src 'none'; script-src ${GIS_KAYNAK}client; frame-src ${GIS_KAYNAK}; connect-src ${GIS_KAYNAK}; style-src 'unsafe-inline' ${GIS_KAYNAK}style; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`;

function sayfa(dil: string, baslik: string, govde: string, durum = 200, ek: { gis?: boolean; ozel?: boolean } = {}): Response {
  const yon = dil === "ar" ? "rtl" : "ltr";
  // GIS köken denetimi için yönlendiren kökeni ister; öteki sayfalarda yönlendiren hiç gönderilmez.
  const yonlendiren = ek.gis ? "strict-origin" : "no-referrer";
  const betik = ek.gis ? `<script src="${GIS_KAYNAK}client" async></script>` : "";
  const html = `<!doctype html><html lang="${kacir(dil)}" dir="${yon}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="${yonlendiren}">
<title>${kacir(baslik)}</title><style>${STIL}</style>${betik}</head><body><main>${govde}</main></body></html>`;
  return new Response(html, {
    status: durum,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-security-policy": ek.gis ? WEB_CSP_GIS : WEB_CSP,
      "x-content-type-options": "nosniff",
      // Bilet ya da hesaba özgü bilgi taşıyan sayfa önbelleğe girmez.
      "cache-control": ek.ozel ? "no-store" : "public, max-age=300",
    },
  });
}

function belgeSayfasi(md: string, eposta: string | undefined): Response {
  const metin = md.replaceAll("<<ILETISIM_EPOSTA>>", eposta && /^[^\s<>"]+@[^\s<>"]+$/.test(eposta) ? eposta : "<<ILETISIM_EPOSTA>>");
  const baslik = /^#\s+(.*)$/m.exec(metin)?.[1] ?? "Kronikler";
  return sayfa("tr", baslik, `<nav><a href="/gizlilik">Gizlilik / Privacy</a><a href="/kosullar">Koşullar / Terms</a><a href="/hesap-sil">Hesap silme / Delete account</a></nav>${mdHtml(metin)}`);
}

export const gizlilikSayfasi = (eposta?: string) => belgeSayfasi(GIZLILIK_MD, eposta);
export const kosullarSayfasi = (eposta?: string) => belgeSayfasi(KOSULLAR_MD, eposta);

interface SilMetni {
  baslik: string;
  giris: string;
  uygulamaBaslik: string;
  adimlar: string[];
  neSilinir: string;
  formBaslik: string;
  formAciklama: string;
  numara: string;
  eposta: string;
  aciklama: string;
  gonder: string;
  alindi: string;
  hata: string;
  sinir: string;
  gizlilik: string;
  googleBaslik: string;
  googleAciklama: string;
  onayBaslik: string;
  /** %1 → karakter adı. */
  onayMetin: string;
  onayKutu: string;
  onayDugme: string;
  silindi: string;
  googleHata: string;
  hesapYok: string;
  biletDoldu: string;
}

export const SIL_METINLERI: Readonly<Record<WebDil, SilMetni>> = {
  tr: {
    baslik: "Kronikler · Hesap silme",
    giris: "Kronikler: Küllerin Mirası çevrimiçi hesabınızı ve verinizi istediğiniz zaman silebilirsiniz. Silme geri alınamaz.",
    uygulamaBaslik: "Uygulama içinden (hemen)",
    adimlar: ["Uygulamayı açın, Çevrimiçi'ye girin.", "Karakter ekranında \"Hesabı sil\"e dokunun.", "Uyarıyı okuyup iki adımda onaylayın. Hesabınız hemen silinir."],
    neSilinir: "Silinenler: hesap kaydı, Google kimliği, profil, onay kaydı, oyuncu numarası, davet kodu, engel listesi ve ilanlarınız. Karakteriniz adı değiştirilmiş, hesabınızla bağı koparılmış sahipsiz bir sakin olarak dünyada kalır. Şikâyet ve yönetim kayıtları yasal saklama için tutulur ama hesabınızla eşleştirilemez.",
    formBaslik: "Uygulamaya erişemiyorsanız",
    formAciklama: "Oyuncu numaranızı (8 hane) ya da hesapla ilgili e-postanızı yazın. Hesabın size ait olduğunu doğrulamak için sizinle iletişime geçebiliriz. İstekler genellikle 30 gün içinde sonuçlanır.",
    numara: "Oyuncu numarası", eposta: "E-posta", aciklama: "Not (isteğe bağlı)", gonder: "Silme isteği gönder",
    alindi: "İsteğiniz alındı. Doğrulamanın ardından hesabınız silinecek.",
    hata: "Lütfen geçerli bir oyuncu numarası ya da e-posta yazın.",
    sinir: "Çok fazla istek gönderildi. Lütfen daha sonra yeniden deneyin.",
    gizlilik: "Gizlilik Politikası",
    googleBaslik: "Google ile doğrulayıp hemen sil",
    googleAciklama: "Uygulamaya giremiyorsan, çevrimiçi hesabını açtığın Google hesabıyla giriş yap. Hesap doğrulanınca silmeyi onaylarsın; istek beklemez.",
    onayBaslik: "Silmeyi onayla",
    onayMetin: "Google hesabın doğrulandı. Silinecek çevrimiçi hesap: %1.",
    onayKutu: "Anladım: hesabım ve verim kalıcı olarak silinecek.",
    onayDugme: "Hesabımı kalıcı olarak sil",
    silindi: "Hesabın silindi. Bu Google hesabıyla yeniden girersen temiz bir hesapla başlarsın.",
    googleHata: "Google hesabı doğrulanamadı. Lütfen yeniden dene.",
    hesapYok: "Bu Google hesabına bağlı bir çevrimiçi hesap yok.",
    biletDoldu: "Onay süresi doldu. Lütfen Google ile yeniden giriş yap.",
  },
  en: {
    baslik: "Kronikler · Delete account",
    giris: "You can delete your Kronikler: Küllerin Mirası online account and data at any time. Deletion cannot be undone.",
    uygulamaBaslik: "In the app (immediate)",
    adimlar: ["Open the app and go to Online.", "On the Character screen, tap \"Delete account\".", "Read the warning and confirm in two steps. Your account is deleted right away."],
    neSilinir: "Deleted: account record, Google ID, profile, consent record, player number, invite code, block list and your notices. Your character stays in the world as an ownerless resident with a new name and no link to your account. Report and moderation records are kept for legal reasons but cannot be matched to your account.",
    formBaslik: "If you cannot access the app",
    formAciklama: "Enter your player number (8 digits) or the e-mail related to your account. We may contact you to verify that the account is yours. Requests are usually completed within 30 days.",
    numara: "Player number", eposta: "E-mail", aciklama: "Note (optional)", gonder: "Send deletion request",
    alindi: "Your request has been received. Your account will be deleted after verification.",
    hata: "Please enter a valid player number or e-mail.",
    sinir: "Too many requests. Please try again later.",
    gizlilik: "Privacy Policy",
    googleBaslik: "Verify with Google and delete now",
    googleAciklama: "If you cannot open the app, sign in with the Google account you used for online mode. Once verified, you confirm the deletion; no waiting.",
    onayBaslik: "Confirm deletion",
    onayMetin: "Your Google account is verified. Online account to delete: %1.",
    onayKutu: "I understand: my account and data will be deleted permanently.",
    onayDugme: "Permanently delete my account",
    silindi: "Your account has been deleted. If you sign in again with this Google account, you start with a clean account.",
    googleHata: "Could not verify the Google account. Please try again.",
    hesapYok: "There is no online account linked to this Google account.",
    biletDoldu: "The confirmation expired. Please sign in with Google again.",
  },
  es: {
    baslik: "Kronikler · Eliminar cuenta",
    giris: "Puedes eliminar tu cuenta en línea de Kronikler: Küllerin Mirası y tus datos cuando quieras. La eliminación no se puede deshacer.",
    uygulamaBaslik: "Desde la aplicación (inmediato)",
    adimlar: ["Abre la aplicación y entra en En línea.", "En la pantalla de Personaje, toca \"Eliminar cuenta\".", "Lee el aviso y confirma en dos pasos. Tu cuenta se elimina al instante."],
    neSilinir: "Se eliminan: registro de cuenta, ID de Google, perfil, registro de aceptación, número de jugador, código de invitación, lista de bloqueos y tus anuncios. Tu personaje permanece en el mundo como residente sin dueño, con otro nombre y sin vínculo con tu cuenta. Los registros de denuncias y moderación se conservan por motivos legales, pero no pueden asociarse a tu cuenta.",
    formBaslik: "Si no puedes acceder a la aplicación",
    formAciklama: "Escribe tu número de jugador (8 dígitos) o el correo relacionado con tu cuenta. Podemos contactarte para verificar que la cuenta es tuya. Las solicitudes suelen resolverse en 30 días.",
    numara: "Número de jugador", eposta: "Correo electrónico", aciklama: "Nota (opcional)", gonder: "Enviar solicitud de eliminación",
    alindi: "Hemos recibido tu solicitud. Tu cuenta se eliminará tras la verificación.",
    hata: "Escribe un número de jugador o un correo válido.",
    sinir: "Demasiadas solicitudes. Inténtalo más tarde.",
    gizlilik: "Política de privacidad",
    googleBaslik: "Verifica con Google y elimina ahora",
    googleAciklama: "Si no puedes abrir la aplicación, inicia sesión con la cuenta de Google que usaste en el modo en línea. Tras verificarla, confirmas la eliminación; sin esperas.",
    onayBaslik: "Confirmar eliminación",
    onayMetin: "Tu cuenta de Google está verificada. Cuenta en línea que se eliminará: %1.",
    onayKutu: "Lo entiendo: mi cuenta y mis datos se eliminarán para siempre.",
    onayDugme: "Eliminar mi cuenta para siempre",
    silindi: "Tu cuenta se ha eliminado. Si vuelves a entrar con esta cuenta de Google, empezarás con una cuenta nueva.",
    googleHata: "No se pudo verificar la cuenta de Google. Inténtalo de nuevo.",
    hesapYok: "No hay ninguna cuenta en línea vinculada a esta cuenta de Google.",
    biletDoldu: "La confirmación caducó. Inicia sesión con Google de nuevo.",
  },
  pt: {
    baslik: "Kronikler · Excluir conta",
    giris: "Você pode excluir sua conta on-line de Kronikler: Küllerin Mirası e seus dados a qualquer momento. A exclusão não pode ser desfeita.",
    uygulamaBaslik: "No aplicativo (imediato)",
    adimlar: ["Abra o aplicativo e entre em On-line.", "Na tela de Personagem, toque em \"Excluir conta\".", "Leia o aviso e confirme em duas etapas. Sua conta é excluída na hora."],
    neSilinir: "São excluídos: registro da conta, ID do Google, perfil, registro de aceite, número de jogador, código de convite, lista de bloqueios e seus anúncios. Seu personagem permanece no mundo como morador sem dono, com outro nome e sem vínculo com sua conta. Registros de denúncias e moderação são mantidos por motivos legais, mas não podem ser associados à sua conta.",
    formBaslik: "Se você não consegue acessar o aplicativo",
    formAciklama: "Digite seu número de jogador (8 dígitos) ou o e-mail relacionado à conta. Podemos entrar em contato para confirmar que a conta é sua. As solicitações costumam ser concluídas em até 30 dias.",
    numara: "Número de jogador", eposta: "E-mail", aciklama: "Observação (opcional)", gonder: "Enviar pedido de exclusão",
    alindi: "Recebemos seu pedido. Sua conta será excluída após a verificação.",
    hata: "Digite um número de jogador ou e-mail válido.",
    sinir: "Pedidos demais. Tente novamente mais tarde.",
    gizlilik: "Política de Privacidade",
    googleBaslik: "Verifique com o Google e exclua agora",
    googleAciklama: "Se você não consegue abrir o aplicativo, entre com a conta Google usada no modo on-line. Depois da verificação, você confirma a exclusão; sem espera.",
    onayBaslik: "Confirmar exclusão",
    onayMetin: "Sua conta Google foi verificada. Conta on-line a excluir: %1.",
    onayKutu: "Entendo: minha conta e meus dados serão excluídos permanentemente.",
    onayDugme: "Excluir minha conta permanentemente",
    silindi: "Sua conta foi excluída. Se entrar de novo com esta conta Google, você começa com uma conta nova.",
    googleHata: "Não foi possível verificar a conta Google. Tente novamente.",
    hesapYok: "Não há conta on-line vinculada a esta conta Google.",
    biletDoldu: "A confirmação expirou. Entre com o Google novamente.",
  },
  ar: {
    baslik: "Kronikler · حذف الحساب",
    giris: "يمكن حذف حسابك على الإنترنت في Kronikler: Küllerin Mirası وبياناتك في أي وقت. لا يمكن التراجع عن الحذف.",
    uygulamaBaslik: "من داخل التطبيق (فورًا)",
    adimlar: ["افتح التطبيق وادخل إلى «على الإنترنت».", "في شاشة الشخصية، اضغط «حذف الحساب».", "اقرأ التحذير وأكّد على خطوتين. يُحذف الحساب فورًا."],
    neSilinir: "ما يُحذف: سجل الحساب، ومعرّف Google، والملف الشخصي، وسجل الموافقة، ورقم اللاعب، ورمز الدعوة، وقائمة الحظر، والإعلانات. تبقى الشخصية في العالم مقيمًا بلا مالك باسم جديد ودون أي صلة بالحساب. تُحفظ سجلات البلاغات والإشراف لأسباب قانونية، لكن لا يمكن ربطها بالحساب.",
    formBaslik: "إذا تعذّر الوصول إلى التطبيق",
    formAciklama: "اكتب رقم اللاعب (8 أرقام) أو البريد الإلكتروني المرتبط بالحساب. قد نتواصل للتحقق من ملكية الحساب. تُنجز الطلبات عادةً خلال 30 يومًا.",
    numara: "رقم اللاعب", eposta: "البريد الإلكتروني", aciklama: "ملاحظة (اختيارية)", gonder: "إرسال طلب الحذف",
    alindi: "تم استلام الطلب. سيُحذف الحساب بعد التحقق.",
    hata: "يرجى كتابة رقم لاعب أو بريد إلكتروني صالح.",
    sinir: "طلبات كثيرة جدًا. يرجى المحاولة لاحقًا.",
    gizlilik: "سياسة الخصوصية",
    googleBaslik: "التحقق عبر Google والحذف فورًا",
    googleAciklama: "إذا تعذّر فتح التطبيق، سجّل الدخول بحساب Google المستخدم في وضع الإنترنت. بعد التحقق تؤكّد الحذف دون انتظار.",
    onayBaslik: "تأكيد الحذف",
    onayMetin: "تم التحقق من حساب Google. الحساب الذي سيُحذف: %1.",
    onayKutu: "فهمت: سيُحذف الحساب والبيانات نهائيًا.",
    onayDugme: "حذف الحساب نهائيًا",
    silindi: "تم حذف الحساب. عند تسجيل الدخول مجددًا بحساب Google هذا تبدأ بحساب جديد.",
    googleHata: "تعذّر التحقق من حساب Google. يرجى المحاولة مجددًا.",
    hesapYok: "لا يوجد حساب على الإنترنت مرتبط بحساب Google هذا.",
    biletDoldu: "انتهت مهلة التأكيد. يرجى تسجيل الدخول عبر Google مجددًا.",
  },
  ru: {
    baslik: "Kronikler · Удаление аккаунта",
    giris: "Онлайн-аккаунт Kronikler: Küllerin Mirası и данные можно удалить в любое время. Удаление необратимо.",
    uygulamaBaslik: "В приложении (сразу)",
    adimlar: ["Откройте приложение и перейдите в «Онлайн».", "На экране персонажа нажмите «Удалить аккаунт».", "Прочитайте предупреждение и подтвердите в два шага. Аккаунт удаляется сразу."],
    neSilinir: "Удаляются: запись аккаунта, идентификатор Google, профиль, запись о согласии, номер игрока, код приглашения, список блокировок и объявления. Персонаж остаётся в мире жителем без владельца, с новым именем и без связи с аккаунтом. Записи жалоб и модерации хранятся по требованиям закона, но не связываются с аккаунтом.",
    formBaslik: "Если нет доступа к приложению",
    formAciklama: "Укажите номер игрока (8 цифр) или электронную почту, связанную с аккаунтом. Для подтверждения владения аккаунтом с вами могут связаться. Обычно запросы выполняются в течение 30 дней.",
    numara: "Номер игрока", eposta: "Электронная почта", aciklama: "Примечание (необязательно)", gonder: "Отправить запрос на удаление",
    alindi: "Запрос получен. Аккаунт будет удалён после проверки.",
    hata: "Укажите корректный номер игрока или адрес почты.",
    sinir: "Слишком много запросов. Попробуйте позже.",
    gizlilik: "Политика конфиденциальности",
    googleBaslik: "Подтвердить через Google и удалить сразу",
    googleAciklama: "Если приложение не открывается, войдите через аккаунт Google, который использовался в онлайн-режиме. После проверки подтвердите удаление — без ожидания.",
    onayBaslik: "Подтверждение удаления",
    onayMetin: "Аккаунт Google подтверждён. Будет удалён онлайн-аккаунт: %1.",
    onayKutu: "Понятно: аккаунт и данные будут удалены безвозвратно.",
    onayDugme: "Удалить аккаунт навсегда",
    silindi: "Аккаунт удалён. При новом входе через этот аккаунт Google начнётся новый аккаунт.",
    googleHata: "Не удалось проверить аккаунт Google. Попробуйте снова.",
    hesapYok: "К этому аккаунту Google не привязан онлайн-аккаунт.",
    biletDoldu: "Срок подтверждения истёк. Войдите через Google ещё раз.",
  },
};

export function webDili(url: URL, istek?: Request): WebDil {
  const q = url.searchParams.get("dil");
  if (q && (WEB_DILLERI as readonly string[]).includes(q)) return q as WebDil;
  const al = (istek?.headers.get("accept-language") ?? "").toLowerCase();
  for (const parca of al.split(",")) {
    const d = parca.trim().slice(0, 2);
    if ((WEB_DILLERI as readonly string[]).includes(d)) return d as WebDil;
  }
  return "tr";
}

const DIL_ADI: Readonly<Record<WebDil, string>> = { tr: "Türkçe", en: "English", es: "Español", pt: "Português", ar: "العربية", ru: "Русский" };

export type SilDurumu = "alindi" | "hata" | "sinir" | "googleHata" | "hesapYok" | "biletDoldu" | "silindi";

/**
 * GET /hesap-sil. `durum`: form gönderiminden sonra gösterilecek not. `google`: GIS istemci kimliği ve giriş adresi
 * (tanımlıysa "Google ile doğrula" bölümü gösterilir; yoksa yalnız istek formu).
 */
export function hesapSilSayfasi(dil: WebDil, durum?: SilDurumu, httpDurum = 200, google?: { istemci: string; giris: string }): Response {
  const m = SIL_METINLERI[dil];
  const diller = WEB_DILLERI.map((d) => `<a href="/hesap-sil?dil=${d}" lang="${d}"${d === dil ? ' aria-current="page"' : ""}>${kacir(DIL_ADI[d])}</a>`).join("");
  const not = durum ? `<p role="status"><strong>${kacir(m[durum])}</strong></p>` : "";
  const govde = `<nav aria-label="Dil">${diller}</nav><h1>${kacir(m.baslik)}</h1>${not}<p>${kacir(m.giris)}</p>
<h2>${kacir(m.uygulamaBaslik)}</h2><ol>${m.adimlar.map((a) => `<li>${kacir(a)}</li>`).join("")}</ol>
<p class="kucuk">${kacir(m.neSilinir)}</p>
${google ? `<h2>${kacir(m.googleBaslik)}</h2><p>${kacir(m.googleAciklama)}</p>
<div id="g_id_onload" data-client_id="${kacir(google.istemci)}" data-login_uri="${kacir(google.giris)}" data-auto_prompt="false" data-context="signin" data-ux_mode="popup"></div>
<div class="g_id_signin" data-type="standard" data-text="signin_with" data-locale="${dil}"></div>` : ""}
<h2>${kacir(m.formBaslik)}</h2><p>${kacir(m.formAciklama)}</p>
<form method="post" action="/hesap-sil/istek">
<input type="hidden" name="dil" value="${dil}">
<label for="numara">${kacir(m.numara)}</label><input id="numara" name="numara" inputmode="numeric" maxlength="10" autocomplete="off">
<label for="eposta">${kacir(m.eposta)}</label><input id="eposta" name="eposta" type="email" maxlength="254" autocomplete="email">
<label for="aciklama">${kacir(m.aciklama)}</label><textarea id="aciklama" name="aciklama" maxlength="500"></textarea>
<div class="gizli" aria-hidden="true"><label for="web">Web</label><input id="web" name="web" tabindex="-1" autocomplete="off"></div>
<button type="submit">${kacir(m.gonder)}</button></form>
<p class="kucuk"><a href="/gizlilik">${kacir(m.gizlilik)}</a></p>`;
  return sayfa(dil, m.baslik, govde, httpDurum, { gis: !!google });
}

/** Google doğrulamasından sonra onay sayfası: kısa ömürlü bilet gizli alanda, onay kutusu zorunlu. */
export function silOnaySayfasi(dil: WebDil, ad: string, bilet: string, hataNotu = false): Response {
  const m = SIL_METINLERI[dil];
  const not = hataNotu ? `<p role="status"><strong>${kacir(m.hata)}</strong></p>` : "";
  const govde = `<h1>${kacir(m.onayBaslik)}</h1>${not}<p>${kacir(m.onayMetin.replace("%1", ad))}</p><p class="kucuk">${kacir(m.neSilinir)}</p>
<form method="post" action="/hesap-sil/google/onay"><input type="hidden" name="dil" value="${dil}"><input type="hidden" name="bilet" value="${kacir(bilet)}">
<label><input type="checkbox" name="onay" value="1" required style="width:auto;margin-inline-end:8px">${kacir(m.onayKutu)}</label>
<button type="submit">${kacir(m.onayDugme)}</button></form>`;
  return sayfa(dil, m.onayBaslik, govde, hataNotu ? 400 : 200, { ozel: true });
}

/** Silme sonucu ya da Google akışı hatası (önbelleğe girmez). */
export function silSonucSayfasi(dil: WebDil, durum: SilDurumu, httpDurum = 200): Response {
  const m = SIL_METINLERI[dil];
  return sayfa(dil, m.baslik, `<h1>${kacir(m.baslik)}</h1><p role="status"><strong>${kacir(m[durum])}</strong></p><p><a href="/hesap-sil?dil=${dil}">${kacir(m.baslik)}</a></p>`, httpDurum, { ozel: true });
}

/** Gövdedeki `dil` alanı geçerliyse o, değilse istek başlığından. */
export function govdeDili(ham: unknown, istek?: Request): WebDil {
  if (typeof ham === "string" && (WEB_DILLERI as readonly string[]).includes(ham)) return ham as WebDil;
  return webDili(new URL("https://x/"), istek);
}

/** [PARAMETRE] Form gövdesinin en büyük boyu (bayt): istek formu ve Google kimlik belirteci formu. */
export const FORM_EN_BUYUK = 4096;
export const GOOGLE_FORM_EN_BUYUK = 8192;
export const FORM_ALANLARI = ["numara", "eposta", "aciklama", "dil", "web"] as const;

/**
 * Gövdeyi en çok `sinir` bayt okur: önce content-length, sonra akış sınırlı okunur (büyük gövde belleğe alınmaz).
 * Sınır aşılırsa undefined.
 */
export async function sinirliOku(istek: Request, sinir: number): Promise<string | undefined> {
  const uzunluk = istek.headers.get("content-length");
  if (uzunluk !== null && (!/^[0-9]{1,12}$/.test(uzunluk) || Number(uzunluk) > sinir)) return undefined;
  if (!istek.body) return "";
  const okuyucu = istek.body.getReader();
  const parcalar: Uint8Array[] = [];
  let toplam = 0;
  try {
    for (;;) {
      const { done, value } = await okuyucu.read();
      if (done) break;
      toplam += value.byteLength;
      if (toplam > sinir) {
        await okuyucu.cancel().catch(() => undefined);
        return undefined;
      }
      parcalar.push(value);
    }
  } catch {
    return undefined;
  }
  const tum = new Uint8Array(toplam);
  let i = 0;
  for (const p of parcalar) {
    tum.set(p, i);
    i += p.byteLength;
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(tum);
  } catch {
    return undefined;
  }
}

/** Form gövdesini nesneye çevirir (urlencoded ya da JSON; en çok `sinir` bayt; yalnız `izinli` alanlar). */
export async function formOku(istek: Request, izinli: readonly string[] = FORM_ALANLARI, sinir = FORM_EN_BUYUK): Promise<Record<string, unknown> | undefined> {
  const metin = await sinirliOku(istek, sinir);
  if (metin === undefined) return undefined;
  const tur = istek.headers.get("content-type") ?? "";
  if (tur.includes("application/json")) {
    try {
      const v: unknown = JSON.parse(metin);
      return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined;
    } catch {
      return undefined;
    }
  }
  const r: Record<string, unknown> = {};
  const izin = new Set(izinli);
  for (const parca of metin.split("&")) {
    const i = parca.indexOf("=");
    if (i < 0) continue;
    try {
      const ad = decodeURIComponent(parca.slice(0, i).replace(/\+/g, " "));
      if (izin.has(ad) && !(ad in r)) r[ad] = decodeURIComponent(parca.slice(i + 1).replace(/\+/g, " "));
    } catch {
      return undefined;
    }
  }
  return r;
}
