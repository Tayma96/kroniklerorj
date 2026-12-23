#!/usr/bin/env bash
# Açılış sinematiği kurgusu: 12 çekim → 720×1280, 25 fps, 1409 kare (56,36 sn, zaman.json ile aynı bölüm sınırları).
# kullanım: sinematik-kurgu.sh <ham klasörü (01_ordular.mp4 … 12_muhur.mp4)> <ara klasör> <çıktı.mp4>
set -euo pipefail
HAM=$1; ARA=$2; CIKTI=$3; G=8   # G: çözülme kare sayısı
# ad  başlangıç(sn)  süre(kare; geçiş payı hariç)  hız çarpanı (1 = 24→25 fps doğal; >1 yavaş, ara kare üretilir)
PLAN=("01_ordular 0 132 1.18" "02_sancak 0 131 1.18" "03_asker 0 132 1.18" "04_atlilar 0 108 1" "05_sehir 0 107 1" "06_koy 0 91 1"
      "07_vergi 0 109 1" "08_ana 0.2 106 1" "09_kervan 0 104 1" "10_cocuklar 0 91 1" "11_yasli 0.1 87 1" "12_muhur 0 211 1.86")
isle() { # tek çekim
  read -r ad bas kare hiz <<<"$1"; local n=$((kare + G)) ara=""
  [ -s "$ARA/$ad.mp4" ] && return 0   # hazır ara dosya yeniden işlenmez
  [ "$hiz" != 1 ] && ara=",setpts=PTS*$hiz,minterpolate=fps=25:mi_mode=mci:mc_mode=obmc:scd=none"
  ffmpeg -v error -y -ss "$bas" -i "$HAM/$ad.mp4" -an -vf "scale=720:1280:flags=lanczos,setsar=1,setpts=N/25/TB$ara,fps=25,tpad=stop_mode=clone:stop=$G,trim=end_frame=$n,setpts=PTS-STARTPTS,format=yuv420p" -frames:v $n -c:v libx264 -crf 10 -preset veryfast "$ARA/$ad.mp4"
}
if [ "${TEK:-}" ]; then for p in "${PLAN[@]}"; do if [[ $p == $TEK* ]]; then isle "$p"; fi; done; exit; fi
export HAM ARA G; export -f isle
printf '%s\n' "${PLAN[@]}" | xargs -P 4 -I{} bash -c 'isle "$1"' _ {}
sn() { awk -v k="$1" 'BEGIN{printf "%.4f", k/25}'; }
# birleştirme: atlılara sert kesme, diğerlerinde kısa çözülme; açılış siyahtan; sonda üst bölüm başlık için kararır
gir=(); f=""; t=0; once="[0:v]"; i=0
for p in "${PLAN[@]}"; do read -r ad _ kare _ <<<"$p"; gir+=(-i "$ARA/$ad.mp4"); if [ $i -gt 0 ]; then
  d=$G; [ "$ad" = 04_atlilar ] && d=1
  f+="$once[$i:v]xfade=transition=fade:duration=$(sn $d):offset=$(sn $t)[x$i];"; once="[x$i]"; fi; t=$((t + kare)); i=$((i + 1)); done
f+="${once}trim=end_frame=1409,eq=contrast=1.03:saturation=0.95,fade=t=in:st=0:d=1.4[g];"
# üst karanlık tek karelik saydam örtüdür; 52,2 sn'den sonra 1,8 sn'de iner
f+="color=black:s=720x1280:r=25,format=rgba,geq=r=6:g=4:b=2:a='255*0.86*clip((0.60-Y/H)/0.14,0,1)',trim=end_frame=1,loop=-1:1,setpts=N/25/TB,fade=t=in:st=52.2:d=1.8:alpha=1[k];"
f+="[g][k]overlay=shortest=1,format=yuv420p[v]"
kod=(-map "[v]" -r 25 -frames:v 1409 -c:v libx264 -profile:v high -preset "${ON:-slow}" -b:v "${HIZ:-1500k}" -maxrate 3000k -bufsize 6000k
     -passlogfile "$ARA/gecis" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -g 125 -an)
# kurgu bir kez hesaplanır (kayıpsıza yakın ara), iki geçişli kodlama ondan yapılır
ffmpeg -v error -y "${gir[@]}" -filter_complex "$f" -map "[v]" -r 25 -frames:v 1409 -c:v libx264 -crf 12 -preset veryfast "$ARA/kurgu.mp4"
kod=("${kod[@]:2}")
ffmpeg -v error -y -i "$ARA/kurgu.mp4" "${kod[@]}" -pass 1 -f null /dev/null
ffmpeg -v error -y -i "$ARA/kurgu.mp4" "${kod[@]}" -pass 2 -movflags +faststart "$CIKTI"
