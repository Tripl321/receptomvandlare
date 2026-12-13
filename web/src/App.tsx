import { useEffect, useMemo, useState } from "react";
import { Moon, Sun } from "lucide-react";
import data from "@/data/ingredients.json";
import RecipeBuilder from "@/RecipeBuilder";
import { Badge } from "@/components/ui/badge";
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
  kalla: string;
}

const { standard, ingredienser } = data as unknown as {
  standard: { droppar_per_ml: number; maatt: Record<string, string> };
  ingredienser: Ingrediens[];
};

const ENHETER: { value: Enhet; label: string }[] = [
  { value: "g", label: "gram (g)" },
  { value: "ml", label: "milliliter (ml)" },
  { value: "droppar", label: "droppar" },
];

function fmt(v: number): string {
  if (!Number.isFinite(v)) return "–";
  return Number(v.toPrecision(4)).toLocaleString("sv-SE");
}

export default function App() {
  const [mangd, setMangd] = useState("10");
  const [fran, setFran] = useState<Enhet>("g");
  const [ravaraId, setRavaraId] = useState(ingredienser[1]?.id ?? "");
  const [densitet, setDensitet] = useState("");
  const [dpm, setDpm] = useState("");
  const [sok, setSok] = useState("");
  const [dark, setDark] = useState(
    () =>
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false),
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const ravara = ingredienser.find((r) => r.id === ravaraId) ?? ingredienser[0];
  const d = parseFloat(densitet) || ravara.densitet;
  const dropparPerMl =
    parseFloat(dpm) || ravara.droppar_per_ml || standard.droppar_per_ml;

  const resultat = useMemo(() => {
    const parsed = parseFloat(mangd);
    const m = Number.isNaN(parsed) ? NaN : parsed;
    const ml = fran === "g" ? m / d : fran === "ml" ? m : m / dropparPerMl;
    return { g: ml * d, ml, droppar: ml * dropparPerMl };
  }, [mangd, fran, d, dropparPerMl]);

  const kategorier = useMemo(() => {
    const m = new Map<string, Ingrediens[]>();
    for (const r of ingredienser) {
      const lista = m.get(r.kategori) ?? [];
      lista.push(r);
      m.set(r.kategori, lista);
    }
    return [...m.entries()];
  }, []);

  const filtrerade = useMemo(() => {
    const q = sok.trim().toLowerCase();
    if (!q) return ingredienser;
    return ingredienser.filter(
      (r) =>
        r.namn.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.kategori.toLowerCase().includes(q),
    );
  }, [sok]);

  const nollstall = () => {
    setMangd("10");
    setFran("g");
    setRavaraId(ingredienser[1]?.id ?? "");
    setDensitet("");
    setDpm("");
  };

  return (
    <div className="bg-background text-foreground min-h-screen">
      <main className="mx-auto w-full max-w-6xl px-4 py-10">
        <header className="mb-8 flex items-start justify-between gap-4">
          <div>
            <Badge variant="secondary" className="mb-3 font-medium">
              DIY · hud- &amp; skäggvård
            </Badge>
            <h1 className="font-display text-4xl font-semibold tracking-tight">
              Receptomvandlare
            </h1>
            <p className="font-display text-primary mt-1 text-xl italic">
              gram &harr; milliliter &harr; droppar
            </p>
            <p className="text-muted-foreground mt-3 max-w-md text-sm">
              För egentillverkad hud- och skäggvård. Densiteter enligt{" "}
              <a
                className="underline underline-offset-2"
                href="https://organicmakers.se/ingredienser-hudvard-vikt-volym-och-omvandlingskalkylator/"
              >
                Organic Makers omvandlingskalkylator
              </a>
              , kompletterade för vanliga oljor.
            </p>
          </div>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={dark ? "Växla till ljust tema" : "Växla till mörkt tema"}
            onClick={() => setDark((v) => !v)}
          >
            {dark ? <Sun /> : <Moon />}
          </Button>
        </header>


        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: "Råvaror i registret", value: String(ingredienser.length) },
            { label: "Kategorier", value: String(kategorier.length) },
            { label: "Standard droppar/ml", value: String(standard.droppar_per_ml) },
            { label: "OM droppinsats (EO)", value: "25/ml" },
          ].map((s) => (
            <Card key={s.label}>
              <CardPanel className="py-4">
                <p className="font-display text-3xl font-semibold tabular-nums">{s.value}</p>
                <p className="text-muted-foreground mt-1 text-xs">{s.label}</p>
              </CardPanel>
            </Card>
          ))}
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-5">
          <div className="lg:col-span-2">
        <Card className="h-full">
          <CardHeader>
            <CardTitle>Omvandla</CardTitle>
            <CardDescription>
              Välj råvara och mängd – resultatet visas i alla tre enheter.
            </CardDescription>
          </CardHeader>
          <CardPanel className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="mangd">Mängd</Label>
                <Input
                  id="mangd"
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={mangd}
                  onChange={(e) => setMangd(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label id="label-fran">Från enhet</Label>
                <Select
                  value={fran}
                  onValueChange={(v) => setFran(v as Enhet)}
                >
                  <SelectTrigger className="w-full" aria-labelledby="label-fran">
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
              </div>
            </div>

            <div className="space-y-1.5">
              <Label id="label-ravara">Råvara</Label>
              <Select value={ravaraId} onValueChange={(v) => setRavaraId(v as string)}>
                <SelectTrigger className="w-full" aria-labelledby="label-ravara">
                  <SelectValue />
                </SelectTrigger>
                <SelectPopup>
                  {kategorier.map(([kat, lista]) => (
                    <SelectGroup key={kat}>
                      <SelectGroupLabel>{kat}</SelectGroupLabel>
                      {lista.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.namn} (d={r.densitet})
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectPopup>
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="densitet">Densitet (g/ml) – förifylld</Label>
                <Input
                  id="densitet"
                  type="number"
                  min="0.01"
                  step="any"
                  inputMode="decimal"
                  value={densitet}
                  placeholder={String(ravara.densitet)}
                  onChange={(e) => setDensitet(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dpm">Droppar per ml – förifylld</Label>
                <Input
                  id="dpm"
                  type="number"
                  min="1"
                  step="any"
                  inputMode="decimal"
                  value={dpm}
                  placeholder={String(ravara.droppar_per_ml ?? standard.droppar_per_ml)}
                  onChange={(e) => setDpm(e.target.value)}
                />
              </div>
            </div>

            <Separator />

            <div
              className="bg-primary text-primary-foreground rounded-xl p-4"
              aria-live="polite"
            >
              <p className="mb-3 text-xs font-medium tracking-wide uppercase opacity-70">
                Resultat
              </p>
              <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-3">
                {(
                  [
                    ["g", "gram (g)", resultat.g],
                    ["ml", "milliliter (ml)", resultat.ml],
                    ["droppar", "droppar", resultat.droppar],
                  ] as const
                ).map(([enhet, label, v]) => (
                  <div
                    key={enhet}
                    className="bg-primary-foreground/10 rounded-lg p-3 text-center"
                  >
                    <span className="font-display block text-3xl font-semibold tabular-nums">
                      {fmt(v)}
                    </span>
                    <span className="text-xs opacity-80">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-muted-foreground text-xs">
              {ravara.namn} – densitet {d} g/ml, {dropparPerMl} droppar/ml.
              Källa: {ravara.kalla}. Standard: 1 droppe = 0,05 ml (
              {standard.droppar_per_ml} droppar/ml); Organic Makers droppinsats
              för eteriska oljor ger ca 25 droppar/ml.
            </p>
          </CardPanel>
          <CardFooter>
            <Button variant="outline" size="sm" onClick={nollstall}>
              Återställ
            </Button>
          </CardFooter>
        </Card>

          </div>
          <div className="lg:col-span-3">
            <RecipeBuilder />
          </div>
        </div>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <Card className="h-full">
              <CardHeader>
                <CardTitle>Alla råvaror</CardTitle>
                <CardDescription>
                  {filtrerade.length} av {ingredienser.length} råvaror – densitet
                  (g/ml) och droppar/ml.
                </CardDescription>
              </CardHeader>
              <CardPanel className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="sok">Sök råvara</Label>
                  <Input
                    id="sok"
                    type="search"
                    value={sok}
                    placeholder="t.ex. jojoba, lavendel, lera…"
                    onChange={(e) => setSok(e.target.value)}
                  />
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Råvara</TableHead>
                      <TableHead>d (g/ml)</TableHead>
                      <TableHead>droppar/ml</TableHead>
                      <TableHead>Kategori</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtrerade.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="text-muted-foreground text-center"
                        >
                          Inga råvaror matchar “{sok}”.
                        </TableCell>
                      </TableRow>
                    )}
                    {filtrerade.map((r) => (
                      <TableRow
                        key={r.id}
                        data-selected={r.id === ravaraId || undefined}
                        className="data-[selected]:bg-accent"
                        aria-current={r.id === ravaraId ? "true" : undefined}
                      >
                        <TableCell className="font-medium">{r.namn}</TableCell>
                        <TableCell className="tabular-nums">{r.densitet}</TableCell>
                        <TableCell className="tabular-nums">
                          {r.droppar_per_ml ?? standard.droppar_per_ml}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{r.kategori}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardPanel>
            </Card>
          </div>
          <div className="lg:col-span-2">
            <Card className="h-full">
              <CardHeader>
                <CardTitle>Hushållsmått</CardTitle>
                <CardDescription>Enligt Organic Makers.</CardDescription>
              </CardHeader>
              <CardPanel>
                <Table>
                  <TableBody>
                    {Object.entries(standard.maatt).map(([m, v]) => (
                      <TableRow key={m}>
                        <TableCell>{m}</TableCell>
                        <TableCell className="text-muted-foreground">{v}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardPanel>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
