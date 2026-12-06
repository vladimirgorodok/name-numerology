"use client";

import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  CalendarDays,
  Download,
  Grid3X3,
  Orbit,
  RefreshCw,
  Target,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

const ALPHABET = "абвгдеёжзийклмнопрстуфхцчшщъыьэюя";
const WEEKDAYS = ["понедельник", "вторник", "среда", "четверг", "пятница", "суббота", "воскресенье"];
const MONTHS = [
  "январь",
  "февраль",
  "март",
  "апрель",
  "май",
  "июнь",
  "июль",
  "август",
  "сентябрь",
  "октябрь",
  "ноябрь",
  "декабрь",
];

const digitPalette = [
  "bg-slate-700",
  "bg-cyan-700",
  "bg-emerald-700",
  "bg-lime-700",
  "bg-amber-600",
  "bg-orange-700",
  "bg-rose-700",
  "bg-indigo-700",
  "bg-stone-700",
];

const chartColors = {
  reference: "hsl(191 72% 35%)",
  name: "hsl(24 82% 50%)",
  match: "hsl(145 58% 34%)",
  muted: "hsl(220 9% 46%)",
};

type CollectionKey = "weekdays" | "months";

type LetterDigit = {
  letter: string;
  digit: number;
};

type Comparison = {
  label: string;
  letters: LetterDigit[];
  digits: number[];
  nameDigits: (number | null)[];
  points: Array<{
    pos: number;
    letter: string;
    reference: number | null;
    name: number | null;
    delta: number | null;
    match: number | null;
  }>;
  matches: number;
  resonance: number;
  sum: number;
};

function normalizeText(value: string) {
  return value.toLocaleLowerCase("ru-RU").replace(/[^а-яё]/g, "");
}

function toDigit(letter: string) {
  const index = ALPHABET.indexOf(letter);
  return index === -1 ? null : (index % 9) + 1;
}

function wordToDigits(value: string): LetterDigit[] {
  return normalizeText(value)
    .split("")
    .map((letter) => ({ letter, digit: toDigit(letter) }))
    .filter((item): item is LetterDigit => item.digit !== null);
}

function digitalRoot(value: number) {
  if (value === 0) return 0;
  return ((value - 1) % 9) + 1;
}

function compareWord(nameDigitsRaw: number[], label: string): Comparison {
  const letters = wordToDigits(label);
  const digits = letters.map((item) => item.digit);
  const limit = Math.max(digits.length, nameDigitsRaw.length);
  let matches = 0;
  let closeness = 0;
  let overlap = 0;

  const points = Array.from({ length: limit }, (_, index) => {
    const reference = digits[index] ?? null;
    const name = nameDigitsRaw[index] ?? null;
    const delta = reference !== null && name !== null ? Math.abs(reference - name) : null;
    if (delta !== null) {
      overlap += 1;
      closeness += 1 - delta / 8;
      if (delta === 0) matches += 1;
    }

    return {
      pos: index + 1,
      letter: letters[index]?.letter ?? "",
      reference,
      name,
      delta,
      match: delta === 0 && reference !== null ? reference : null,
    };
  });

  const base = overlap ? (closeness / overlap) * 72 : 0;
  const exact = overlap ? (matches / overlap) * 28 : 0;

  return {
    label,
    letters,
    digits,
    nameDigits: Array.from({ length: limit }, (_, index) => nameDigitsRaw[index] ?? null),
    points,
    matches,
    resonance: Math.round(base + exact),
    sum: digits.reduce((total, digit) => total + digit, 0),
  };
}

function makeScoreData(nameDigits: number[], items: string[]) {
  return items.map((item) => {
    const comparison = compareWord(nameDigits, item);
    return {
      label: item,
      short: item.slice(0, 3),
      resonance: comparison.resonance,
      matches: comparison.matches,
      sum: comparison.sum,
      root: digitalRoot(comparison.sum),
    };
  });
}

function makeBreathData(nameDigits: number[], items: string[]) {
  const rows: Array<{ index: number; segment: string; reference: number; name: number | null }> = [];
  items.forEach((item) => {
    wordToDigits(item).forEach((letterDigit) => {
      const index = rows.length;
      rows.push({
        index: index + 1,
        segment: item.slice(0, 3),
        reference: letterDigit.digit,
        name: nameDigits.length ? nameDigits[index % nameDigits.length] : null,
      });
    });
  });
  return rows;
}

function makeClockData(nameDigits: number[], items: string[]) {
  const referenceDigits = items.flatMap((item) => wordToDigits(item).map((letter) => letter.digit));
  return Array.from({ length: 9 }, (_, index) => {
    const digit = index + 1;
    return {
      digit: String(digit),
      name: nameDigits.filter((item) => item === digit).length,
      reference: referenceDigits.filter((item) => item === digit).length,
    };
  });
}

function makeTriad(nameDigits: number[]) {
  if (!nameDigits.length) return [];
  let row = nameDigits;
  const layers = [{ label: "имя", value: row.join(" ") }];
  while (row.length > 1 && layers.length < 5) {
    row = row.slice(1).map((digit, index) => digitalRoot(digit + row[index]));
    layers.push({ label: `слой ${layers.length}`, value: row.join(" ") });
  }
  return layers;
}

function downloadProfile(name: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${normalizeText(name) || "profile"}-digits.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function ChartMount({ mounted, children }: { mounted: boolean; children: ReactNode }) {
  if (!mounted) return <div className="h-full rounded-md bg-muted/40" />;
  return children;
}

function Metric({ label, value, icon: Icon }: { label: string; value: string | number; icon: typeof Activity }) {
  return (
    <div className="flex min-h-24 flex-col justify-between rounded-md border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3 text-muted-foreground">
        <span className="text-xs font-medium uppercase tracking-normal">{label}</span>
        <Icon className="size-4" aria-hidden="true" />
      </div>
      <div className="text-2xl font-semibold tabular-nums text-foreground">{value}</div>
    </div>
  );
}

function DigitStrip({ letters }: { letters: LetterDigit[] }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(42px,1fr))] gap-2">
      {letters.map((item, index) => (
        <div key={`${item.letter}-${index}`} className="overflow-hidden rounded-md border bg-card text-center shadow-sm">
          <div className="border-b bg-muted px-2 py-1 text-xs text-muted-foreground">{index + 1}</div>
          <div className="px-2 py-2 text-base font-medium uppercase">{item.letter}</div>
          <div className={cn("px-2 py-1 text-sm font-semibold text-white", digitPalette[item.digit - 1])}>{item.digit}</div>
        </div>
      ))}
    </div>
  );
}

function Heatmap({ nameDigits, items }: { nameDigits: number[]; items: string[] }) {
  return (
    <div className="space-y-2">
      {items.map((item) => {
        const comparison = compareWord(nameDigits, item);
        return (
          <div key={item} className="grid grid-cols-[92px_1fr_48px] items-center gap-3 rounded-md border bg-card px-3 py-2">
            <div className="truncate text-sm font-medium capitalize">{item}</div>
            <div className="flex min-w-0 gap-1 overflow-hidden">
              {comparison.points.map((point) => (
                <div
                  key={`${item}-${point.pos}`}
                  className={cn(
                    "flex h-7 min-w-7 items-center justify-center rounded-sm text-xs font-semibold",
                    point.match ? "bg-emerald-700 text-white" : "bg-muted text-muted-foreground",
                  )}
                >
                  {point.reference ?? ""}
                </div>
              ))}
            </div>
            <div className="text-right text-sm font-semibold tabular-nums">{comparison.resonance}%</div>
          </div>
        );
      })}
    </div>
  );
}

function AlphabetMatrix() {
  const groups = Array.from({ length: 9 }, (_, index) => ({
    digit: index + 1,
    letters: ALPHABET.split("").filter((_, letterIndex) => letterIndex % 9 === index),
  }));

  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-9">
      {groups.map((group) => (
        <div key={group.digit} className="rounded-md border bg-card p-2 text-center shadow-sm">
          <div className={cn("mx-auto mb-2 flex size-7 items-center justify-center rounded-sm text-sm font-bold text-white", digitPalette[group.digit - 1])}>
            {group.digit}
          </div>
          <div className="text-xs uppercase leading-5 text-muted-foreground">{group.letters.join(" ")}</div>
        </div>
      ))}
    </div>
  );
}

export function NameNumerologyApp() {
  const [name, setName] = useState("Владимир");
  const [collection, setCollection] = useState<CollectionKey>("weekdays");
  const [selected, setSelected] = useState(WEEKDAYS[0]);
  const [installPrompt, setInstallPrompt] = useState<Event | null>(null);
  const [mounted, setMounted] = useState(false);

  const items = collection === "weekdays" ? WEEKDAYS : MONTHS;
  const title = collection === "weekdays" ? "Дни недели" : "Месяцы";
  const nameLetters = useMemo(() => wordToDigits(name), [name]);
  const nameDigits = useMemo(() => nameLetters.map((item) => item.digit), [nameLetters]);
  const scoreData = useMemo(() => makeScoreData(nameDigits, items), [items, nameDigits]);
  const breathData = useMemo(() => makeBreathData(nameDigits, items), [items, nameDigits]);
  const clockData = useMemo(() => makeClockData(nameDigits, items), [items, nameDigits]);
  const activeComparison = useMemo(() => compareWord(nameDigits, selected), [nameDigits, selected]);
  const triad = useMemo(() => makeTriad(nameDigits), [nameDigits]);
  const best = scoreData.reduce((winner, item) => (item.resonance > winner.resonance ? item : winner), scoreData[0]);
  const root = digitalRoot(nameDigits.reduce((total, digit) => total + digit, 0));

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setSelected(items[0]);
  }, [items]);

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const profilePayload = {
    name,
    normalized: normalizeText(name),
    nameDigits,
    collection,
    scoreData,
    activeComparison,
    alphabet: ALPHABET,
  };

  return (
    <main className="min-h-screen bg-zinc-50 text-foreground">
      <section className="border-b bg-background">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="space-y-2">
              <Badge variant="secondary" className="w-fit rounded-sm">PWA</Badge>
              <h1 className="text-2xl font-semibold tracking-normal text-zinc-950 sm:text-3xl">Числовой профиль имени</h1>
              <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
                Расчет повторяет структуру файла: русские буквы переводятся в ряд 1-9, затем имя сравнивается с днями недели, месяцами и общими циклами.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {installPrompt ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    const prompt = installPrompt as Event & { prompt?: () => Promise<void> };
                    prompt.prompt?.();
                    setInstallPrompt(null);
                  }}
                >
                  <Download className="size-4" aria-hidden="true" />
                  Установить
                </Button>
              ) : null}
              <Button variant="outline" onClick={() => downloadProfile(name, profilePayload)}>
                <Download className="size-4" aria-hidden="true" />
                JSON
              </Button>
              <Button variant="outline" onClick={() => setName("Владимир")}>
                <RefreshCw className="size-4" aria-hidden="true" />
                Сброс
              </Button>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="rounded-md border bg-card p-4 shadow-sm">
              <Label htmlFor="name" className="text-sm font-medium">Имя или фраза</Label>
              <Input
                id="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-2 h-12 text-lg"
                placeholder="Введите имя"
              />
              <div className="mt-4">
                <DigitStrip letters={nameLetters} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
              <Metric label="сумма" value={nameDigits.reduce((total, digit) => total + digit, 0)} icon={Activity} />
              <Metric label="корень" value={root} icon={Target} />
              <Metric label="лучший цикл" value={best?.label ?? "-"} icon={CalendarDays} />
              <Metric label="резонанс" value={`${best?.resonance ?? 0}%`} icon={Grid3X3} />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Tabs defaultValue="charts" className="space-y-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <TabsList className="grid w-full grid-cols-4 sm:w-auto">
              <TabsTrigger value="charts">Графики</TabsTrigger>
              <TabsTrigger value="heatmap">Матрица</TabsTrigger>
              <TabsTrigger value="clock">Циферблат</TabsTrigger>
              <TabsTrigger value="rules">Алфавит</TabsTrigger>
            </TabsList>
            <div className="grid grid-cols-2 rounded-md border bg-card p-1 shadow-sm">
              <Button
                type="button"
                variant={collection === "weekdays" ? "default" : "ghost"}
                size="sm"
                onClick={() => setCollection("weekdays")}
                className="rounded-sm"
              >
                Неделя
              </Button>
              <Button
                type="button"
                variant={collection === "months" ? "default" : "ghost"}
                size="sm"
                onClick={() => setCollection("months")}
                className="rounded-sm"
              >
                Месяцы
              </Button>
            </div>
          </div>

          <TabsContent value="charts" className="space-y-5">
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)]">
              <div className="rounded-md border bg-card p-4 shadow-sm">
                <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-base font-semibold">{title}</h2>
                    <p className="text-sm text-muted-foreground">Сводный рейтинг совпадений и близости рядов.</p>
                  </div>
                  <Badge variant="outline" className="w-fit rounded-sm">{nameDigits.join(" ") || "-"}</Badge>
                </div>
                <div className="h-[320px]">
                  <ChartMount mounted={mounted}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={scoreData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="short" tickLine={false} axisLine={false} />
                        <YAxis tickLine={false} axisLine={false} domain={[0, 100]} />
                        <Tooltip />
                        <Bar dataKey="resonance" radius={[5, 5, 0, 0]}>
                          {scoreData.map((entry) => (
                            <Cell key={entry.label} fill={entry.label === best?.label ? chartColors.name : chartColors.reference} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartMount>
                </div>
              </div>

              <div className="rounded-md border bg-card p-4 shadow-sm">
                <div className="mb-4 flex flex-wrap gap-2">
                  {items.map((item) => (
                    <Button
                      key={item}
                      type="button"
                      variant={selected === item ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelected(item)}
                      className="h-8 rounded-sm capitalize"
                    >
                      {item.slice(0, 3)}
                    </Button>
                  ))}
                </div>
                <Separator className="mb-4" />
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold capitalize">{selected}</h2>
                    <p className="text-sm text-muted-foreground">Точная сетка из исходного файла.</p>
                  </div>
                  <Badge className="rounded-sm">{activeComparison.matches} совп.</Badge>
                </div>
                <div className="h-[260px]">
                  <ChartMount mounted={mounted}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={activeComparison.points} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="pos" tickLine={false} axisLine={false} />
                        <YAxis tickLine={false} axisLine={false} domain={[0, 9]} />
                        <Tooltip />
                        <Line type="monotone" dataKey="reference" stroke={chartColors.reference} strokeWidth={2.2} dot={{ r: 3 }} connectNulls={false} />
                        <Line type="monotone" dataKey="name" stroke={chartColors.name} strokeWidth={2.2} dot={{ r: 3 }} connectNulls={false} />
                        <Line type="monotone" dataKey="match" stroke={chartColors.match} strokeWidth={0} dot={{ r: 5, fill: chartColors.match }} connectNulls={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </ChartMount>
                </div>
              </div>
            </div>

            <div className="rounded-md border bg-card p-4 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold">Дыхание цикла</h2>
                  <p className="text-sm text-muted-foreground">Непрерывная линия всех выбранных слов и повтор имени по тому же шагу.</p>
                </div>
                <Activity className="size-5 text-muted-foreground" aria-hidden="true" />
              </div>
              <div className="h-[280px]">
                <ChartMount mounted={mounted}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={breathData} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="index" tickLine={false} axisLine={false} />
                      <YAxis tickLine={false} axisLine={false} domain={[0, 9]} />
                      <Tooltip />
                      <Area type="monotone" dataKey="reference" stroke={chartColors.reference} fill="hsl(191 72% 35% / 0.14)" strokeWidth={2} />
                      <Area type="monotone" dataKey="name" stroke={chartColors.name} fill="hsl(24 82% 50% / 0.12)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </ChartMount>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="heatmap" className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="rounded-md border bg-card p-4 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold">Совпадения по позициям</h2>
                <Grid3X3 className="size-5 text-muted-foreground" aria-hidden="true" />
              </div>
              <Heatmap nameDigits={nameDigits} items={items} />
            </div>
            <div className="rounded-md border bg-card p-4 shadow-sm">
              <h2 className="mb-4 text-base font-semibold">Слои имени</h2>
              <div className="space-y-2">
                {triad.map((item) => (
                  <div key={item.label} className="flex items-center justify-between rounded-md border bg-background px-3 py-2">
                    <span className="text-sm text-muted-foreground">{item.label}</span>
                    <span className="font-mono text-sm font-semibold">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="clock" className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div className="rounded-md border bg-card p-4 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold">Циферблат 1-9</h2>
                <Orbit className="size-5 text-muted-foreground" aria-hidden="true" />
              </div>
              <div className="h-[360px]">
                <ChartMount mounted={mounted}>
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={clockData} outerRadius="78%">
                      <PolarGrid />
                      <PolarAngleAxis dataKey="digit" />
                      <Radar dataKey="reference" stroke={chartColors.reference} fill={chartColors.reference} fillOpacity={0.22} />
                      <Radar dataKey="name" stroke={chartColors.name} fill={chartColors.name} fillOpacity={0.18} />
                      <Tooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                </ChartMount>
              </div>
            </div>
            <div className="rounded-md border bg-card p-4 shadow-sm">
              <h2 className="mb-4 text-base font-semibold">Частотная шкала</h2>
              <div className="h-[360px]">
                <ChartMount mounted={mounted}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={clockData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="digit" tickLine={false} axisLine={false} />
                      <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="reference" fill={chartColors.reference} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="name" fill={chartColors.name} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartMount>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="rules" className="space-y-5">
            <div className="rounded-md border bg-card p-4 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold">Матрица расчета</h2>
                <Badge variant="outline" className="rounded-sm">1-9</Badge>
              </div>
              <AlphabetMatrix />
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-md border bg-card p-4 shadow-sm">
                <div className="text-sm text-muted-foreground">Файл</div>
                <div className="mt-2 text-xl font-semibold">3 листа</div>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">Графики, циферблат и дыхание недели сохранены как статичные ряды без формул.</p>
              </div>
              <div className="rounded-md border bg-card p-4 shadow-sm">
                <div className="text-sm text-muted-foreground">Пример</div>
                <div className="mt-2 font-mono text-xl font-semibold">3 4 1 5 1 5 1 9</div>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">Так раскладывается имя «Владимир» по найденной алфавитной сетке.</p>
              </div>
              <div className="rounded-md border bg-card p-4 shadow-sm">
                <div className="text-sm text-muted-foreground">Срезы</div>
                <div className="mt-2 text-xl font-semibold">неделя и год</div>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">Та же механика применена к месяцам, рейтингу резонанса, матрице совпадений и циферблату.</p>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </section>
    </main>
  );
}
