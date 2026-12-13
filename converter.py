#!/usr/bin/env python3
"""Omvandlare for DIY hud- och skaggvardsrecept: gram <-> ml <-> droppar.

Densiteter ar hamtade fran organicmakers.se omvandlingskalkylator
(https://organicmakers.se/ingredienser-hudvard-vikt-volym-och-omvandlingskalkylator/)
med komplettering for vanliga basoljor och eteriska oljor.

Formler:
  ml     = g / densitet
  g      = ml * densitet
  droppar = ml * droppar_per_ml
"""

import argparse
import json
import sys
import unicodedata
from pathlib import Path

DATAFIL = Path(__file__).with_name("ingredients.json")
ENHETER = ("g", "ml", "droppar")


def ladda_data():
    with DATAFIL.open(encoding="utf-8") as f:
        return json.load(f)


def normalisera(text):
    text = unicodedata.normalize("NFKD", text.lower())
    return "".join(c for c in text if not unicodedata.combining(c))


def hitta_ingrediens(sok, ingredienser):
    sok_n = normalisera(sok)
    for ing in ingredienser:
        if normalisera(ing["id"]) == sok_n:
            return ing
    träffar = [
        ing for ing in ingredienser
        if sok_n in normalisera(ing["id"]) or sok_n in normalisera(ing["namn"])
    ]
    if len(träffar) == 1:
        return träffar[0]
    if len(träffar) > 1:
        print("Flera råvaror matchade, välj ett id:", file=sys.stderr)
        for ing in träffar:
            print(f"  {ing['id']}  - {ing['namn']} (d={ing['densitet']})", file=sys.stderr)
        sys.exit(2)
    print(f"Hittade ingen råvara som matchar '{sok}'. Prova --lista.", file=sys.stderr)
    sys.exit(2)


def omvandla(mangd, fran, till, densitet, droppar_per_ml):
    if fran == "g":
        ml = mangd / densitet
    elif fran == "ml":
        ml = mangd
    else:
        ml = mangd / droppar_per_ml
    if till == "g":
        return ml * densitet
    if till == "ml":
        return ml
    return ml * droppar_per_ml


def formatera(v):
    return f"{v:.4g}"


def main():
    if len(sys.argv) > 1 and sys.argv[1] == "recept":
        recept_parser = argparse.ArgumentParser(
            prog="converter.py recept",
            description="Bygg ett recept steg-för-steg: råvara:mängd:enhet ...",
        )
        recept_parser.add_argument("rader", nargs="+", help="t.ex. jojobaolja:50:g sheasmor-paradoxa:20:g")
        recept_parser.add_argument("--total", type=float, default=None, help="skala till totalvikt i gram")
        recept_parser.add_argument("--namn", default="Mitt recept", help="receptnamn")
        rargs = recept_parser.parse_args(sys.argv[2:])
        data = ladda_data()
        bygg_recept(rargs, data["ingredienser"], data["standard"]["droppar_per_ml"])
        return

    parser = argparse.ArgumentParser(
        description="Omvandla gram, ml och droppar for hud- och skaggvardsråvaror."
    )
    parser.add_argument("mangd", nargs="?", help="mängd (t.ex. 10), eller 'recept' för receptläge")
    parser.add_argument("fran", nargs="?", choices=ENHETER, help="från-enhet: g, ml eller droppar")
    parser.add_argument("ravara", nargs="?", help="råvara (id eller namn, t.ex. jojobaolja)")
    parser.add_argument("till", nargs="?", choices=ENHETER, help="till-enhet (valfritt; visar alla annars)")
    parser.add_argument("--droppar-ml", type=float, default=None,
                        help="egen droppstorlek: droppar per ml (standard 20, Organic Makers droppinsats 25)")
    parser.add_argument("--densitet", type=float, default=None,
                        help="egen densitet i g/ml (overstyr råvarans värde)")
    parser.add_argument("--lista", action="store_true", help="lista alla råvaror med densitet")
    args = parser.parse_args()

    data = ladda_data()
    ingredienser = data["ingredienser"]
    standard_droppar = data["standard"]["droppar_per_ml"]

    if args.lista:
        nu_kategori = None
        for ing in ingredienser:
            if ing["kategori"] != nu_kategori:
                nu_kategori = ing["kategori"]
                print(f"\n== {nu_kategori} ==")
            dpm = ing.get("droppar_per_ml", standard_droppar)
            print(f"  {ing['id']:<24} d={ing['densitet']:<5} droppar/ml={dpm:<3} {ing['namn']}")
        return

    if not (args.mangd is not None and args.fran and args.ravara):
        parser.print_help()
        sys.exit(1)

    mangd = float(args.mangd)
    ing = hitta_ingrediens(args.ravara, ingredienser)
    densitet = args.densitet if args.densitet is not None else ing["densitet"]
    droppar_per_ml = args.droppar_ml if args.droppar_ml is not None else ing.get("droppar_per_ml", standard_droppar)

    if args.till:
        resultat = omvandla(mangd, args.fran, args.till, densitet, droppar_per_ml)
        print(f"{formatera(mangd)} {args.fran} {ing['namn']} = {formatera(resultat)} {args.till}")
    else:
        print(f"{ing['namn']}  (densitet {densitet} g/ml, {droppar_per_ml:g} droppar/ml)")
        for enhet in ENHETER:
            resultat = omvandla(mangd, args.fran, enhet, densitet, droppar_per_ml)
            print(f"  {formatera(resultat):>10} {enhet}")


def bygg_recept(args, ingredienser, standard_droppar):
    rader = []
    for rad in args.rader:
        delar = rad.rsplit(":", 2)
        if len(delar) != 3 or delar[2] not in ENHETER:
            print(f"Ogiltig rad '{rad}' – format: råvara:mängd:enhet (enhet: g, ml eller droppar)", file=sys.stderr)
            sys.exit(2)
        sok, mangd, enhet = delar[0], float(delar[1]), delar[2]
        ing = hitta_ingrediens(sok, ingredienser)
        d = ing["densitet"]
        dpm = ing.get("droppar_per_ml", standard_droppar)
        ml = omvandla(mangd, enhet, "ml", d, dpm)
        rader.append({"ing": ing, "mangd": mangd, "enhet": enhet, "d": d, "dpm": dpm,
                      "ml": ml, "g": ml * d})

    if not rader:
        print("Ange minst en rad: python3 converter.py recept jojobaolja:50:g ...", file=sys.stderr)
        sys.exit(1)

    total_g = sum(r["g"] for r in rader)
    faktor = (args.total / total_g) if args.total and total_g > 0 else 1.0

    print(f"\n{args.namn} – totalt {formatera(total_g * faktor)} g\n")
    print(f"  {'Råvara':<34} {'mängd':>10} {'≈ g':>10} {'≈ ml':>10} {'≈ droppar':>10}")
    for r in rader:
        print(f"  {r['ing']['namn']:<34} {formatera(r['mangd'] * faktor):>7} {r['enhet']:>2} "
              f"{formatera(r['g'] * faktor):>10} {formatera(r['ml'] * faktor):>10} "
              f"{formatera(r['ml'] * r['dpm'] * faktor):>10}")

    print("\nSteg för steg:")
    for i, r in enumerate(rader, 1):
        g, ml, droppar = r["g"] * faktor, r["ml"] * faktor, r["ml"] * r["dpm"] * faktor
        if r["enhet"] == "g":
            s = f"Väg upp {formatera(g)} g {r['ing']['namn']} (≈ {formatera(ml)} ml, {formatera(droppar)} droppar)"
        elif r["enhet"] == "ml":
            s = f"Mät upp {formatera(ml)} ml {r['ing']['namn']} (≈ {formatera(g)} g, {formatera(droppar)} droppar)"
        else:
            s = f"Droppa i {formatera(droppar)} droppar {r['ing']['namn']} (≈ {formatera(ml)} ml, {formatera(g)} g)"
        print(f"  {i}. {s}")
    print(f"  {len(rader) + 1}. Blanda ingredienserna i angiven ordning. Förvara mörkt och svalt.")


if __name__ == "__main__":
    main()
