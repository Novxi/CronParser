# CronParser ⏰

Anlaşılması zor cron ifadelerini **insan diline** çeviren ve bir sonraki çalışma zamanlarını hesaplayan bir araç. Cron'u kafadan okumaya çalışmaya son.

> `*/15 9-17 * * 1-5` →  *"saat 9-17 arası, her 15 dakikada bir, Pazartesi–Cuma günleri çalışır."*

## Özellikler

- 🗣️ Cron ifadesini **Türkçe açıklamaya** çevirir
- ⏭️ Bir sonraki **5 çalışma zamanını** hesaplar (+ "ne kadar sonra")
- ✅ Geçerlilik kontrolü ve anlaşılır hata mesajları
- 📋 Hazır örnekler (her saat başı, hafta içi, ayın 1'i...)
- 🧩 `*`, `*/n`, `a-b`, `a,b,c` ve kombinasyonlarını destekler
- 🧠 Cron'un dom/dow "VEYA" kuralını doğru uygular

## Desteklenen Alanlar

```
 ┌───────── dakika (0-59)
 │ ┌─────── saat (0-23)
 │ │ ┌───── ayın günü (1-31)
 │ │ │ ┌─── ay (1-12)
 │ │ │ │ ┌─ haftanın günü (0-6, 0=Pazar)
 │ │ │ │ │
 * * * * *
```

## Kullanılan Teknolojiler

- Vanilla JavaScript (özel cron ayrıştırıcı + zaman eşleştirme)
- HTML5, CSS3

## Çalıştırma

Kurulum yok — `index.html` dosyasını tarayıcıda aç.

## Nasıl Çalışır

Her cron alanı, izin verilen değerler kümesine (`Set`) çözümlenir. Sonraki çalışma zamanları, şu andan itibaren dakika dakika ilerleyerek her dakikanın ifadeyle eşleşip eşleşmediği kontrol edilerek bulunur. Ayın günü ve haftanın günü alanlarının ikisi de belirtilmişse cron standardına uygun olarak **VEYA** mantığı uygulanır.

---

Geliştiren: **Mert Kaya** · [github.com/Novxi](https://github.com/Novxi)
