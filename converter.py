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
    parser = argparse.ArgumentParser(
        description="Omvandla gram, ml och droppar for hud- och skaggvardsråvaror."
    )
    parser.add_argument("mangd", nargs="?", type=float, help="mängd, t.ex. 10 eller 2,5")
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

    ing = hitta_ingrediens(args.ravara, ingredienser)
    densitet = args.densitet if args.densitet is not None else ing["densitet"]
    droppar_per_ml = args.droppar_ml if args.droppar_ml is not None else ing.get("droppar_per_ml", standard_droppar)

    if args.till:
        resultat = omvandla(args.mangd, args.fran, args.till, densitet, droppar_per_ml)
        print(f"{formatera(args.mangd)} {args.fran} {ing['namn']} = {formatera(resultat)} {args.till}")
    else:
        print(f"{ing['namn']}  (densitet {densitet} g/ml, {droppar_per_ml:g} droppar/ml)")
        for enhet in ENHETER:
            resultat = omvandla(args.mangd, args.fran, enhet, densitet, droppar_per_ml)
            print(f"  {formatera(resultat):>10} {enhet}")


if __name__ == "__main__":
    main()
