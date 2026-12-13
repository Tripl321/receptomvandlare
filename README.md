# Receptomvandlare – g / ml / droppar

Omvandlare för recept i egentillverkad hud- och skäggvård (DIY kosmetika).
Konverterar mellan **gram (g)**, **milliliter (ml)** och **droppar** per råvara,
beräknat från råvarans densitet (g/ml) och droppstorlek (droppar/ml).

## Formler

- `ml = g / densitet`
- `g = ml × densitet`
- `droppar = ml × droppar_per_ml` (standard: 1 droppe = 0,05 ml → **20 droppar/ml**)
- Organic Makers droppinsats för eteriska oljor ger ca **25 droppar/ml** (1 g ≈ 30 droppar)

## Användning

### Webbläsare (fristående)
Bygg och öppna `index.html`:

```bash
python3 build_html.py   # genererar index.html från mallen + datan
# öppna index.html i valfri webbläsare
```

### Kommandorad
```bash
python3 converter.py 10 g jojobaolja            # visar g, ml och droppar
python3 converter.py 5 ml glycerin droppar      # ml -> droppar
python3 converter.py 30 droppar eterisk-olja-generell g
python3 converter.py 2 g olja-generell ml --densitet 0.91   # egen densitet
python3 converter.py --lista                     # alla råvaror
```

## Källor för densiteter

- Primär referens: [Organic Makers – vikt, volym och omvandlingskalkylator](https://organicmakers.se/ingredienser-hudvard-vikt-volym-och-omvandlingskalkylator/)
  (densiteter för deras råvaror, mått: 1 miniskopa = 0,05 ml, 1 kryddmått = 1 ml, 1 tsk = 5 ml, 1 msk = 15 ml;
  eteriska oljor ca 0,9 g/ml, 1 ml ≈ 25 droppar från deras droppinsats; lavendelblommor 0,13 g/ml m.m.)
- Komplettering: vanliga vegetabiliska oljor ligger på 0,91–0,93 g/ml; ricinolja ca 0,96 g/ml;
  citrus-eteriska oljor 0,84–0,87, träoljor upp till ~0,98; honung ca 1,4 g/ml; etanol ca 0,81 g/ml.
  Se fältet `kalla` per råvara i `ingredients.json`.

## Filer

- `ingredients.json` – råvaror med densitet (g/ml), droppar/ml, kategori och källa
- `converter.py` – CLI-omvandlare
- `index.template.html` + `build_html.py` – mall och byggskript för `index.html`
- `test_converter.py` – enkla enhetstester

## Att tänka på

- Fasta råvaror (vaxer, smör, pulver) anges som **volymvikt** – densiteten beror på form
  (pellets vs solid bit). För exakta recept: väg upp allt.
- Droppstorlek varierar med pipett/droppkork och vätskans viskositet – justera "droppar per ml" vid behov.
- Recept i viktprocent är säkrast: i 100 g produkt = 1 viktprocent 1 g.
