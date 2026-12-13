#!/usr/bin/env python3
"""Enkla enhetstester för omvandlingslogiken."""

import json
from pathlib import Path

import converter


def test_omvandling():
    data = json.loads((Path(__file__).with_name("ingredients.json")).read_text(encoding="utf-8"))
    std = data["standard"]["droppar_per_ml"]

    # Vatten: 1 g = 1 ml = 20 droppar
    assert abs(converter.omvandla(100, "g", "ml", 1.0, std) - 100) < 1e-9
    assert abs(converter.omvandla(100, "g", "droppar", 1.0, std) - 2000) < 1e-9
    assert abs(converter.omvandla(20, "droppar", "ml", 1.0, std) - 1.0) < 1e-9

    # Jojobaolja d=0.87: 87 g = 100 ml
    assert abs(converter.omvandla(87, "g", "ml", 0.87, std) - 100) < 1e-9
    assert abs(converter.omvandla(100, "ml", "g", 0.87, std) - 87) < 1e-9

    # Glycerin d=1.26: 10 ml = 12,6 g
    assert abs(converter.omvandla(10, "ml", "g", 1.26, std) - 12.6) < 1e-9

    # Eterisk olja d=0.9, 25 droppar/ml: 1 ml = 25 droppar = 0,9 g; 30 droppar = 1,2 ml = 1,08 g
    assert abs(converter.omvandla(1, "ml", "droppar", 0.9, 25) - 25) < 1e-9
    assert abs(converter.omvandla(30, "droppar", "g", 0.9, 25) - 1.08) < 1e-9

    # Round-trip g -> ml -> g
    for d in (0.87, 0.9, 1.26, 1.4):
        assert abs(converter.omvandla(converter.omvandla(7.3, "g", "ml", d, std), "ml", "g", d, std) - 7.3) < 1e-9


def test_hitta():
    data = converter.ladda_data()
    assert converter.hitta_ingrediens("jojobaolja", data["ingredienser"])["densitet"] == 0.87
    assert converter.hitta_ingrediens("Jojobaolja", data["ingredienser"])["id"] == "jojobaolja"
    assert converter.hitta_ingrediens("glycerin", data["ingredienser"])["densitet"] == 1.26


if __name__ == "__main__":
    test_omvandling()
    test_hitta()
    print("Alla tester godkända.")
