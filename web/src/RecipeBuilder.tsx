import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import data from "@/data/ingredients.json";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardPanel,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectPopup,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Enhet = "g" | "ml" | "droppar";

interface Ingrediens {
  id: string;
  namn: string;
  densitet: number;
  droppar_per_ml?: number;
  kategori: string;
}

interface Rad {
  id: string;
  ingrediensId: string;
  mangd: string;
  enhet: Enhet;
}

const { standard, ingredienser } = data as unknown as {
  standard: { droppar_per_ml: number };
  ingredienser: Ingrediens[];
};

const ENHETER: { value: Enhet; label: string }[] = [
  { value: "g", label: "g" },
  { value: "ml", label: "ml" },
  { value: "droppar", label: "droppar" },
];

function fmt(v: number): string {
  if (!Number.isFinite(v)) return "–";
  return Number(v.toPrecision(4)).toLocaleString("sv-SE");
}

function tillMl(mangd: number, enhet: Enhet, d: number, dpm: number): number {
  if (enhet === "g") return mangd / d;
  if (enhet === "ml") return mangd;
  return mangd / dpm;
}

const LS_KEY = "receptomvandlare-recept";

function lasRecept(): { namn: string; rader: Rad[] } {
  try {
    const sparat = JSON.parse(localStorage.getItem(LS_KEY) || "null");
    if (sparat && Array.isArray(sparat.rader)) return sparat;
  } catch {
    /* ogiltigt sparat värde */
  }
  return {
    namn: "Mitt recept",
    rader: [
      { id: crypto.randomUUID(), ingrediensId: "jojobaolja", mangd: "50", enhet: "g" },
      { id: crypto.randomUUID(), ingrediensId: "sheasmor-paradoxa", mangd: "20", enhet: "g" },
      { id: crypto.randomUUID(), ingrediensId: "eterisk-olja-generell", mangd: "10", enhet: "droppar" },
    ],
  };
}

export default function RecipeBuilder() {
  const [namn, setNamn] = useState("");
  const [rader, setRader] = useState<Rad[]>([]);
  const [nyIngrediens, setNyIngrediens] = useState("jojobaolja");
  const [skala, setSkala] = useState("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const sparat = lasRecept();
    setNamn(sparat.namn);
    setRader(sparat.rader);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      localStorage.setItem(LS_KEY, JSON.stringify({ namn, rader }));
    }
  }, [namn, rader, hydrated]);

  const kategorier = useMemo(() => {
    const m = new Map<string, Ingrediens[]>();
    for (const r of ingredienser) {
      const lista = m.get(r.kategori) ?? [];
      lista.push(r);
      m.set(r.kategori, lista);
    }
    return [...m.entries()];
  }, []);

  const radInfo = rader.map((rad) => {
    const ing = ingredienser.find((i) => i.id === rad.ingrediensId) ?? ingredienser[0];
    const d = ing.densitet;
    const dpm = ing.droppar_per_ml ?? standard.droppar_per_ml;
    const m = parseFloat(rad.mangd);
    const ml = Number.isNaN(m) ? NaN : tillMl(m, rad.enhet, d, dpm);
    return { rad, ing, d, dpm, ml, g: Number.isNaN(ml) ? NaN : ml * d };
  });

  const totalG = radInfo.reduce((s, r) => s + (Number.isNaN(r.g) ? 0 : r.g), 0);
  const skalaFaktor = useMemo(() => {
    const onskad = parseFloat(skala);
    if (Number.isNaN(onskad) || onskad <= 0 || totalG <= 0) return 1;
    return onskad / totalG;
  }, [skala, totalG]);

  const uppdatera = (id: string, patch: Partial<Rad>) =>
    setRader((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const laggTill = () =>
    setRader((rs) => [
      ...rs,
      { id: crypto.randomUUID(), ingrediensId: nyIngrediens, mangd: "10", enhet: "g" },
    ]);

  const taBort = (id: string) => setRader((rs) => rs.filter((r) => r.id !== id));

  const flytta = (id: string, dir: -1 | 1) =>
    setRader((rs) => {
      const i = rs.findIndex((r) => r.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= rs.length) return rs;
      const kopia = [...rs];
      [kopia[i], kopia[j]] = [kopia[j], kopia[i]];
      return kopia;
    });

  const steg = radInfo.map(({ rad, ing, dpm, ml, g }, i) => {
    const skaladG = g * skalaFaktor;
    const skaladMl = ml * skalaFaktor;
    const skaladDroppar = skaladMl * dpm;
    let vad: string;
    let ovrigt: string;
    if (rad.enhet === "g") {
      vad = `Väg upp ${fmt(skaladG)} g ${ing.namn}`;
      ovrigt = ` (≈ ${fmt(skaladMl)} ml, ${fmt(skaladDroppar)} droppar)`;
    } else if (rad.enhet === "ml") {
      vad = `Mät upp ${fmt(skaladMl)} ml ${ing.namn}`;
      ovrigt = ` (≈ ${fmt(skaladG)} g, ${fmt(skaladDroppar)} droppar)`;
    } else {
      vad = `Droppa i ${fmt(skaladDroppar)} droppar ${ing.namn}`;
      ovrigt = ` (≈ ${fmt(skaladMl)} ml, ${fmt(skaladG)} g)`;
    }
    return `${i + 1}. ${vad}${ovrigt}`;
  });

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Recept – steg för steg</CardTitle>
        <CardDescription>
          Bygg ett recept av råvaror. Mängder skalas automatiskt till önskad
          totalvikt och varje steg visar även de andra enheterna.
        </CardDescription>
      </CardHeader>
      <CardPanel className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Ingredienser", value: String(rader.length) },
            { label: "Totalvikt", value: `${fmt(totalG * skalaFaktor)} g` },
            {
              label: "Största andel",
              value: radInfo.length
                ? `${fmt((Math.max(...radInfo.map((r) => (Number.isNaN(r.g) ? 0 : r.g))) / (totalG || 1)) * 100)} %`
                : "–",
            },
          ].map((s) => (
            <div key={s.label} className="bg-muted/60 rounded-lg p-3 text-center">
              <p className="font-display text-xl font-semibold tabular-nums">{s.value}</p>
              <p className="text-muted-foreground text-[11px]">{s.label}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="recept-namn">Receptnamn</Label>
            <Input
              id="recept-namn"
              value={namn}
              onChange={(e) => setNamn(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="skala">Skala till totalvikt (g)</Label>
            <Input
              id="skala"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={skala}
              placeholder={fmt(totalG)}
              onChange={(e) => setSkala(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex-1 space-y-1.5">
            <Label id="label-ny">Lägg till råvara</Label>
            <Select value={nyIngrediens} onValueChange={(v) => setNyIngrediens(v as string)}>
              <SelectTrigger className="w-full" aria-labelledby="label-ny">
                <SelectValue />
              </SelectTrigger>
              <SelectPopup>
                {kategorier.map(([kat, lista]) => (
                  <SelectGroup key={kat}>
                    <SelectGroupLabel>{kat}</SelectGroupLabel>
                    {lista.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.namn}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectPopup>
            </Select>
          </div>
          <div className="flex items-end">
            <Button onClick={laggTill}>
              <Plus /> Lägg till
            </Button>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Råvara</TableHead>
              <TableHead>Mängd</TableHead>
              <TableHead>Enhet</TableHead>
              <TableHead className="text-right">≈ g</TableHead>
              <TableHead className="w-24"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rader.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground text-center">
                  Inga ingredienser ännu – lägg till en råvara ovan.
                </TableCell>
              </TableRow>
            )}
            {radInfo.map(({ rad, ing, g }) => (
              <TableRow key={rad.id}>
                <TableCell className="font-medium">{ing.namn}</TableCell>
                <TableCell>
                  <Input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    className="w-24"
                    value={rad.mangd}
                    aria-label={`Mängd ${ing.namn}`}
                    onChange={(e) => uppdatera(rad.id, { mangd: e.target.value })}
                  />
                </TableCell>
                <TableCell>
                  <Select
                    value={rad.enhet}
                    onValueChange={(v) => uppdatera(rad.id, { enhet: v as Enhet })}
                  >
                    <SelectTrigger
                      className="w-28"
                      aria-label={`Enhet ${ing.namn}`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectPopup>
                      {ENHETER.map((e) => (
                        <SelectItem key={e.value} value={e.value}>
                          {e.label}
                        </SelectItem>
                      ))}
                    </SelectPopup>
                  </Select>
                </TableCell>
                <TableCell className="tabular-nums text-muted-foreground">
                  {Number.isNaN(g) ? "–" : fmt(g * skalaFaktor)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Flytta ${ing.namn} uppåt`}
                      onClick={() => flytta(rad.id, -1)}
                    >
                      <ArrowUp />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Flytta ${ing.namn} nedåt`}
                      onClick={() => flytta(rad.id, 1)}
                    >
                      <ArrowDown />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Ta bort ${ing.namn}`}
                      onClick={() => taBort(rad.id)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <Separator />

        <div className="bg-muted/50 rounded-xl border p-4">
          <h3 className="font-display text-lg font-semibold">
            {namn || "Recept"} – totalt {fmt(totalG * skalaFaktor)} g
          </h3>
          <ol className="mt-2 list-decimal space-y-1.5 ps-5 text-sm">
            {steg.length === 0 && (
              <li className="text-muted-foreground list-none">
                Steg visas när receptet har ingredienser.
              </li>
            )}
            {steg.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
            {steg.length > 0 && (
              <li>
                Blanda ingredienserna i angiven ordning. Förvara i slutet
                förpackning, mörkt och svalt.
              </li>
            )}
          </ol>
        </div>
      </CardPanel>
      <CardFooter>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setNamn("Mitt recept");
            setRader([]);
            setSkala("");
          }}
        >
          Rensa recept
        </Button>
      </CardFooter>
    </Card>
  );
}
