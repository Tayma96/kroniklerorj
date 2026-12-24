// Yankı etiketi: seçim, oyuncunun GERÇEKTEN ne yaptığına göre hatırlanır (ödülüne göre değil).
// Her kartın seçenekleri sırayla bir harf: i iyilik/cömertlik · d dürüstlük · h hırs/eli sıkılık · l hile · s cesaret · t temkin · - iz bırakmaz
// (oyun, sohbet, zevk ve aile düzeni kararları: "doğruluk sende alışkanlık" denmez). Listede olmayan kart deltaEtiketi'ne düşer.
const HARF = { i: "comert", d: "durust", h: "hirs", l: "hile", s: "cesur", t: "temkin" } as const;
const KART = `
emanet_kese dt|kuyudaki_oglak st|gece_misafiri it|son_soz i-|yarim_ekmek ih|eski_rakip ih|dusen_kese dl|bag_cocugu i-|kuyu_sirasi hd|tuz_yolu ht|iki_yetim dl|genc_seyyar hd
orta_cirak_hata id|gec_kutuk -i|gec_cesme i-|gec_hesap d-|orta_borc st|orta_tefeci hd|orta_vergi ls|orta_usta ts|orta_miras hi|kriz_kitlik hi|cocuk_kus i-|cocuk_yalan dl
genc_ilkask --|genc_meydan st|yetiskin_ortaklik st|yasli_vasiyet ih|yol_dervis --|yol_kacak hd|yol_asker --|yol_haydut ts|cocuk_kavga st|cocuk_kese ld|cocuk_cirak --|yetiskin_kumar -t
yetiskin_yangin s-|yasli_hac --|yasli_torun --|yasli_miras dt|frak_gorev ld|frak_cekisme -t|frak_dedikodu ld|dilenci ih|kese ld|hasta it|haydut ts|tuccar st|dervis i-|kavga st|sifa_otu -i
kayip_cocuk i-|kumar -t|borc ih|vaiz i-|usta_teklif --|at_pazari -t|yetim ih|harac hd|aracilik it|kaside i-|comert_yuku i-|golge_davet ld|lekeli_ad d-|cocuk_oyun --|cocuk_kabadayi st|cocuk_kitap --
es_dargin i-|es_hastalik i-|evlat_dert i-|evlat_dugun ih|yasli_ocakbasi --|yasli_vakif ih|yasli_hekim t-|carsi_yangin st|sel_baskini i-|hac_daveti --|kervan_ortak st|haydut_teklif ld|yetim_cirak ih
vali_vergi hi|beylik_sadakat ts|spekulasyon st|lonca_sadakat st|isci_zammi ih|kusurlu_sikayet dl|usta_siparis --|dost_rakip dh|es_kusluk i-|es_hediye i-|evlat_yalan dl|cocuk_hayal i-|at_nal --
yasli_nasihat ih|yasli_eskidost ih|lonca_oy --|cirak_hata ih|cocukluk_kus i-|cocukluk_kese dl|vali_dilek i-|cocuk_kus_kuscu i-|genc_muhurlu_mektup dl|orta_yangin_iki_kapi ih|yasli_sandik --
cocuk_firtina st|genc_suclama dl|yetiskin_kuyu i-|yetiskin_gurbetci it|orta_sirdas d-|yasli_cinar ih|genc_at_yarisi st|genc_usta_sirri dl|orta_terazi dl|orta_komsu_duvar ti|mulk_kiraci_dert ih
yasli_cesme it|tavuk_davasi dl|iki_evin_kedisi i-|kefil_imzasi it|usta_sirri_d493 ih|bulunan_kese dl|yalanci_sahit dl|adini_tasiyan i-|nami_satan d-
orta_kalfa ihi|orta_goc --|orta_evlat i-|orta_hayal --|orta_dost ih|orta_beden t-|orta_ana i--|orta_mektep i-|orta_dukkan st|orta_sir --
son_kahya di-|son_kumar i-t|son_iltizam hi|son_olmeden i--|son_vasiyet ---|son_vakif ii-|son_rahat --|son_kardes id-|son_sefer -sh|son_dost i-|son_meclis ---|son_gelin -i
ata_comert -i|ata_hirs i-|ata_durust dl|ata_hile ih|ata_cesur s-|ata_temkin ti|es_yabanci i-`;
// Hikâye yayları: "yay sahne:harfler" (aynı harfler).
const YAY = `
dilsiz_ozan s1:t- s2:d- s2b:i-|yanik_degirmen s1:di s2:dl s2b:st|panayir_pehlivani s1:st s2:dl s2b:ih|gocmen_kafilesi s1:ih s2:i- s2b:ih|son_sefer s1:s- s2:st s2b:ih|issiz_han s1:sh s2:i- s2b:s-
kuyumcu_emaneti s1:d- s2:d- s2b:dh|kan_davasi s1:ts s2:i- s2b:st|define s1:t- s2:st|yukselis s1:-- s2:d-|veba s1:it s2:ih|cukurdaki_yoldas s1:s- s2:i- s3:ih|gizli_ask s1:-- s2:dl|isyan s1:i- s2h:st s2b:hd
kitlik_kisi s1:ih s2:i-|sahte_dervis s1:dlt|cephe_cagri s1:st s2:st|kervan_komplo s1:ld s2:ld|tekke_sirri s1:-- s2:dt|yasak_ask s1:sl s2:st|saray_entrika s1:st s2:i-|miras_kavgasi s1:dl|lonca_secimi s1:di
kayip_kardes s1:it s2:ih|namus_duello s1:st s2:i-|sifa_supheli s1:d-|torun_ocagi s1:-- s2:d-|eski_dost_vedasi s1:i- s2:i- s2b:--|golgeden_cikis s1:i- s2:dl|gec_sevda s1:st s2:--|imza_ve_kalip s1:st s2:dl s2b:dh
kislik_ambar s1:ih s2:dh s2b:i-`;
export const KART_ET: Record<string, string> = Object.fromEntries([
  ...KART.trim().split(/[|\n]/).map((x) => x.trim().split(" ") as [string, string]),
  ...YAY.trim().split(/[|\n]/).flatMap((x) => { const [yay, ...l] = x.trim().split(" "); return l.map((y) => { const [sahne, h] = y.split(":"); return [`${yay}.${sahne}`, h] as [string, string]; }); }),
]);
// "id:i" ya da "yay.sahne:i" → eğilim; null: iz bırakmaz; undefined: listede yok.
export function kartEtiketi(anahtar: string): (typeof HARF)[keyof typeof HARF] | null | undefined {
  const [id, i] = anahtar.split(":"), h = KART_ET[id]?.[Number(i)];
  return h === undefined ? undefined : h === "-" ? null : HARF[h as keyof typeof HARF];
}
