// Sinematiğin durdurulabilir saati: uygulama arka plandayken geçen süre sayılmaz.
export class SahneSaati {
  private birikim = 0;
  private bas: number | null;
  constructor(private simdi: () => number = Date.now) { this.bas = simdi(); }
  /** Durduğu süre hariç geçen milisaniye. */
  gecen(): number { return this.birikim + (this.bas == null ? 0 : this.simdi() - this.bas); }
  dur() { this.birikim = this.gecen(); this.bas = null; }
  sur() { if (this.bas == null) this.bas = this.simdi(); }
  sifirla() { this.birikim = 0; if (this.bas != null) this.bas = this.simdi(); }
}

/** `basla` anında başlayan `sure` uzunluğundaki sesin şu anki yeri: ne kadar beklenecek, kaçıncı ms'den çalınacak; bittiyse null. */
export function sesYeri(gecen: number, basla: number, sure: number): { bekle: number; konum: number } | null {
  if (gecen < basla) return { bekle: basla - gecen, konum: 0 };
  return gecen - basla < sure ? { bekle: 0, konum: gecen - basla } : null;
}
