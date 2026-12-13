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

### Webbapp (React + coss ui)
Webbläsarversionen i `web/` är byggd med [coss ui](https://coss.com/ui)
(Cal.coms designsystem, Base UI + Tailwind CSS v4) – komponenterna ligger i
`web/src/components/ui/`:

```bash
cd web
npm install
npm run dev      # utvecklingsserver
npm run build    # tsc + vite build -> web/dist
```

### Fristående HTML (utan build)
`index.html` i repots rot är en äldre fristående variant:

```bash
python3 build_html.py   # genererar index.html från mallen + datan
```

### Kommandorad
```bash
python3 converter.py 10 g jojobaolja            # visar g, ml och droppar
python3 converter.py 5 ml glycerin droppar      # ml -> droppar
python3 converter.py 30 droppar eterisk-olja-generell g
python3 converter.py 2 g olja-generell ml --densitet 0.91   # egen densitet
python3 converter.py --lista                     # alla råvaror
```

### Recept (steg-för-steg) i CLI
```bash
python3 converter.py recept jojobaolja:50:g sheasmor-paradoxa:20:g eterisk-olja-generell:10:droppar --total 100 --namn "Skäggolja"
# rader anges som råvara:mängd:enhet (enhet: g, ml eller droppar); --total skalar till önskad totalvikt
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
- `web/` – webbomvandlare i React + coss ui (`web/src/components/ui/`)
- `index.template.html` + `build_html.py` – äldre fristående HTML-variant
- `test_converter.py` – enkla enhetstester

## Att tänka på

- Fasta råvaror (vaxer, smör, pulver) anges som **volymvikt** – densiteten beror på form
  (pellets vs solid bit). För exakta recept: väg upp allt.
- Droppstorlek varierar med pipett/droppkork och vätskans viskositet – justera "droppar per ml" vid behov.
- Recept i viktprocent är säkrast: i 100 g produkt = 1 viktprocent 1 g.
