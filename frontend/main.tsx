import React, {
  useState as state,
  useEffect as effect,
  useMemo as memo,
  useRef,
} from "react";
import { createRoot } from "react-dom/client";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import {
  ChartNoAxesCombined,
  History,
  ScanSearch,
  BookOpen,
  Target,
  Settings,
  Upload,
  UserRoundPlus,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  RefreshCw,
  Volume2,
  VolumeX,
  FlipVertical2,
  Star,
  Download,
  ExternalLink,
  X,
  Lightbulb,
  RotateCcw,
  ArrowRight,
  Clock3,
  LayoutDashboard,
  Menu,
  Check,
  Search,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";

const tags: any = {
  brilliant: ["!!", "Блестящий", "#23bbb1"],
  great: ["!", "Великолепный", "#569beb"],
  best: ["★", "Лучший", "#80b545"],
  excellent: ["✓", "Отличный", "#91bb6d"],
  good: ["✓", "Хороший", "#87986e"],
  book: ["▤", "Теория", "#b68d62"],
  forced: ["□", "Вынужденный", "#898e9a"],
  inaccuracy: ["?!", "Неточность", "#e3ae30"],
  mistake: ["?", "Ошибка", "#e98232"],
  miss: ["×", "Упущение", "#db7090"],
  blunder: ["??", "Зевок", "#df514a"],
};
const nav = [
  "Обзор",
  "Статистика",
  "История партий",
  "Разбор партии",
  "Тренировки",
  "Дебюты",
  "Настройки",
];
const icons = [
  LayoutDashboard,
  ChartNoAxesCombined,
  History,
  ScanSearch,
  Target,
  BookOpen,
  Settings,
];
const modes = ["Быстрый", "Стандартный", "Глубокий"];
const ls = localStorage;
const player = (g: any, n: string) => (g.black.toLowerCase() === n ? 1 : 0);
const result = (g: any, n: string) =>
  g.result === "1/2-1/2"
    ? "Ничья"
    : (g.result === "1-0") === !player(g, n)
      ? "Победа"
      : "Поражение";
const pct = (a: number, b: number) =>
  b ? Math.round((a / b) * 100) + "%" : "—";
const avg = (a: number[]) =>
  a.length ? (a.reduce((s, v) => s + v, 0) / a.length).toFixed(1) + "%" : "—";
const busy = (g: any) => g && g.progress >= 0 && g.progress < 100;
function Badge({ tag }: { tag: string }) {
  return tags[tag] ? (
    <i style={{ background: tags[tag][2] }}>{tags[tag][0]}</i>
  ) : null;
}
function Logo() {
  return (
    <svg width="38" height="42" viewBox="0 0 40 44" fill="#9acc5d">
      <path d="M12 38h25v4H7l2-5c2-7 8-10 14-15l-1-5-6 6-9 3-5-6L15 7V1l7 5C33 8 40 21 36 35H18c7-6 12-11 10-19 0 9-9 13-16 22Z" />
      <path fill="#21211e" d="M12 15l6-3-2 4z" />
    </svg>
  );
}
import { createPortal } from "react-dom";
function Levy({ shot, flip, boardRef, angry }) {
  const face = useRef<HTMLDivElement>(null);
  const [rays, draw] = state<any>(null);
  React.useLayoutEffect(() => {
    draw(null);
    if (!shot || !boardRef.current || !face.current) return;
    const box = boardRef.current.getBoundingClientRect();
    const head = face.current.getBoundingClientRect();
    const file = shot.square.charCodeAt(0) - 97,
      rank = 8 - Number(shot.square[1]);
    const x = box.left + (box.width * ((flip ? 7 - file : file) + 0.5)) / 8;
    const y = box.top + (box.height * ((flip ? 7 - rank : rank) + 0.5)) / 8;
    draw({
      shot,
      x,
      y,
      head,
    });
    const stop = () => draw(null);
    const timer = setTimeout(stop, 680);
    window.addEventListener("resize", stop);
    window.addEventListener("scroll", stop);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", stop);
      window.removeEventListener("scroll", stop);
    };
  }, [shot, flip]);
  return (
    <div className={angry ? "levy angry" : "levy"} ref={face}>
      <img
        src={angry ? "/levy.png" : "/levy-calm.png"}
        alt={angry ? "Сердитый Леви" : "Спокойный Леви"}
      />
      {shot && rays?.shot === shot &&
        createPortal(
          <svg key={shot.id} className="lasers" aria-hidden="true">
            {(angry ? [141 / 360, 221 / 360] : [64 / 158, 95 / 158]).map(
              (offset) => {
                const x = rays.head.left + rays.head.width * offset;
                const ey =
                  rays.head.top +
                  rays.head.height * (angry ? 128 / 360 : 64 / 166);
                return (
                  <g key={x}>
                    <line
                      x1={x}
                      y1={ey}
                      x2={rays.x}
                      y2={rays.y}
                      stroke="#ff1026"
                      strokeWidth="5"
                    />
                    <line
                      x1={x}
                      y1={ey}
                      x2={rays.x}
                      y2={rays.y}
                      stroke="#fff6dc"
                      strokeWidth="1.7"
                    />
                    <circle
                      cx={x}
                      cy={ey}
                      r="4"
                      fill="#fff"
                      stroke="#ff2637"
                      strokeWidth="2"
                    />
                  </g>
                );
              },
            )}
            <g transform={"translate(" + rays.x + " " + rays.y + ")"}>
              <circle r="6" fill="#fff" />
              <path
                className="impact"
                d="M0 -24L4 -5 20 -14 6 0 24 8 5 5 6 24 0 7 -17 20 -6 3 -24 -4 -5 -5 -9 -20 -2 -8Z"
                fill="#fff2b0"
              />
            </g>
          </svg>,
          document.body,
        )}
    </div>
  );
}
async function api(path: string, data?: any) {
  const res = await fetch(
    "/api/" + path,
    data === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        },
  );
  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw Error(
      typeof err?.detail === "string"
        ? err.detail
        : "Не удалось выполнить запрос (" + res.status + ")",
    );
  }
  return res.json();
}
let audio: AudioContext;
function tone(high: boolean) {
  if (ls.mute === "1") return;
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator(),
      g = audio.createGain();
    o.connect(g);
    g.connect(audio.destination);
    o.frequency.value = high ? 460 : 260;
    g.gain.value = 0.11;
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.1);
    o.start();
    o.stop(audio.currentTime + 0.11);
  } catch {}
}
function Graph({ values, index, onPick, rating = false }: any) {
  if (values.length < 1) return <small>Пока нет данных</small>;
  const lo = Math.min(...values),
    hi = Math.max(...values);
  const points = values.map((v: number, i: number) => [
    (i * 1000) / Math.max(1, values.length - 1),
    rating
      ? 90 - (80 * (v - lo)) / Math.max(1, hi - lo)
      : 50 - 46 * Math.tanh(v / 420),
  ]);
  const path = "M" + points.join(" L");
  return (
    <svg
      className="graph"
      viewBox="0 0 1000 100"
      preserveAspectRatio="none"
      onClick={(e) => {
        let r = e.currentTarget.getBoundingClientRect();
        onPick?.(
          Math.round(((e.clientX - r.left) / r.width) * (points.length - 1)),
        );
      }}
    >
      <path
        d={path + " L1000,100 L0,100Z"}
        fill={rating ? "#96c75740" : "#dbdbd7"}
      />
      <path
        d={path}
        fill="none"
        stroke={rating ? "#9aca60" : "#fff"}
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
      {!rating && <path d="M0 50H1000" stroke="#888" strokeDasharray="7 6" />}
      {points[index] && (
        <path
          d={"M" + points[index][0] + " 0v100"}
          stroke="#81b64c"
          strokeWidth={6}
        />
      )}
    </svg>
  );
}

function Review({ g, owner, go, train, refresh, theme, muted, setMute }: any) {
  const history = memo(() => {
    const b = new Chess();
    b.loadPgn(g.pgn);
    return b.history({ verbose: true });
  }, [g.pgn]);
  const [pos, setPos] = state(
      train !== null ? train : owner === "demo" ? 31 : 1,
    ),
    [flip, setFlip] = state(!!player(g, owner)),
    [run, setRun] = state(false),
    [tab, setTab] = state(0),
    [level, setLevel] = state(1),
    [from, select] = state(""),
    [extra, branch] = state<string[]>([]),
    [quiz, test] = state(train !== null),
    [tip, say] = state(""),
    [hint, show] = state(false);
  const list = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const [shot, fire] = state(null);
  function capture(m) {
    if (!m?.captured || tab !== 0) {
      fire(null);
      return;
    }
    const square = m.isEnPassant() ? m.to[0] + m.from[1] : m.to;
    fire({ square, id: performance.now() });
  }
  effect(() => fire(null), [flip, tab]);
  const row = g.rows[pos - 1],
    move = history[pos - 1],
    end = history.length;
  const board = new Chess(
    (quiz ? move?.before : move?.after) || new Chess().fen(),
  );
  for (const m of extra) board.move(m);
  const last = extra.length
    ? board.history({ verbose: true }).at(-1)
    : quiz
      ? null
      : move;
  const score = g.rows[(quiz ? pos - 1 : pos) - 1]?.score || 0;
  const view = (n: number) => {
    capture(n > pos ? history[n - 1] : null);
    setPos(Math.max(0, Math.min(n, end)));
    branch([]);
    test(false);
    show(false);
    say("");
    select("");
  };
  function jump(n: number) {
    setRun(false);
    view(n);
    tone(history[n - 1]?.isCapture());
  }
  effect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        document.querySelector("dialog") ||
        ["INPUT", "SELECT", "TEXTAREA"].includes(
          (e.target as HTMLElement).tagName,
        )
      )
        return;
      if (e.key === "ArrowLeft") jump(pos - 1);
      if (e.key === "ArrowRight") jump(pos + 1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [pos]);
  effect(() => {
    if (!run) return;
    if (pos >= end) {
      setRun(false);
      return;
    }
    const t = setTimeout(() => {
      view(pos + 1);
      tone(false);
    }, 1050);
    return () => clearTimeout(t);
  }, [run, pos]);
  effect(() => {
    const el = list.current?.querySelector(".chosen") as HTMLElement;
    if (el)
      list.current.scrollTop =
        el.offsetTop - list.current.clientHeight / 2 + 20;
  }, [pos, tab, quiz]);
  function play(a: string, b: string) {
    try {
      const promote = board.get(a as any)?.type === "p" && /[18]/.test(b);
      const m = board.move({
        from: a,
        to: b,
        promotion: promote ? prompt("Фигура: q, r, b, n", "q") || "q" : "q",
      });
      select("");
      setRun(false);
      if (quiz) {
        if (m.san !== row.best) {
          say("Попробуй ещё раз. Движок выбрал другой ход.");
          return false;
        }
        ls["solved" + g.id + pos] = "1";
        if (m.san === move.san) capture(m);
        test(false);
        say("Верно! " + m.san + " В партии сыграно " + move.san + ".");
        show(false);
        return true;
      }
      if (!extra.length && history[pos]?.san === m.san) jump(pos + 1);
      else {
        branch([...extra, m.san]);
        capture(m);
        tone(m.isCapture());
      }
      return true;
    } catch {
      return false;
    }
  }
  const styles: any = {};
  if (last)
    for (const s of [last.from, last.to])
      styles[s] = { backgroundColor: "#ecdb5288" };
  if (from) {
    styles[from] = { backgroundColor: "#ffe46caa" };
    for (const m of board.moves({ square: from as any, verbose: true }))
      styles[m.to] = {
        background: "radial-gradient(#24251855 22%,transparent 24%)",
      };
  }
  const arrow =
    quiz && hint
      ? row.uci
      : !quiz && !extra.length && row?.acc < 86
        ? row.reply
        : "";
  const coord = (s: string) => {
    let x = s.charCodeAt(0) - 97,
      y = 8 - Number(s[1]);
    return {
      left: ((flip ? 7 - x : x) + 0.91) * 12.5 + "%",
      top: ((flip ? 7 - y : y) + 0.09) * 12.5 + "%",
    };
  };
  function person(black: boolean) {
    const idx = pos - 1 - ((pos - 1) % 2 === Number(black) ? 0 : 1),
      seconds = g.clocks[idx];
    const pieces = board.board().flat().filter(Boolean);
    const diff = ["q", "r", "b", "n", "p"].map(
      (p, i) =>
        [1, 2, 2, 2, 8][i] -
        pieces.filter((t) => t.type === p && t.color === (black ? "w" : "b"))
          .length,
    );
    return (
      <div className="person">
        <div className={"avatar " + (black ? "black" : "")}>
          {black ? "♛" : "♚"}
        </div>
        <div className="grow">
          <b>{black ? g.black : g.white}</b>{" "}
          <small>{black ? g.br : g.wr}</small>
          <div className="captured">
            {diff.map((v, i) => "♛♜♝♞♟"[i].repeat(Math.max(0, v)))}
          </div>
        </div>
        <strong className={"clock " + (black ? "black" : "")}>
          {seconds != null && <Clock3 size={16} />}
          {seconds != null
            ? Math.floor(seconds / 60) +
              ":" +
              String(Math.floor(seconds % 60)).padStart(2, "0")
            : g.result === "1/2-1/2"
              ? "½"
              : g.result[black ? 2 : 0]}
        </strong>
      </div>
    );
  }
  function retry() {
    fire(null);
    setRun(false);
    branch([]);
    test(true);
    say("");
    show(false);
    select("");
    setFlip(pos % 2 === 0);
    setTab(0);
  }
  const critical = g.rows
    .map((r, i) => ({ ...r, i }))
    .filter((r) => r.i % 2 === player(g, owner))
    .sort((a, b) => a.acc - b.acc)[0];
  const accuracy = (side: number) =>
    avg(g.rows.filter((_, i) => i % 2 === side).map((r) => r.acc));
  const note = tags[row?.tag];
  return (
    <div className="review">
      <section className="play">
        {person(!flip)}
        <div className="board" ref={boardRef}>
          <div className="meter">
            <div
              style={{ height: 50 + 48 * Math.tanh(score / 400) + "%" }}
            ></div>
            <b style={score < 0 ? { top: 6, color: "white" } : { bottom: 6 }}>
              {Math.abs(score) > 9000
                ? "M" + Math.max(0, 10000 - Math.abs(score))
                : (Math.abs(score) / 100).toFixed(1)}
            </b>
          </div>
          <Chessboard
            options={{
              position: board.fen(),
              boardOrientation: flip ? "black" : "white",
              darkSquareStyle: {
                backgroundColor: theme ? "#7691a7" : "#779556",
              },
              lightSquareStyle: {
                backgroundColor: theme ? "#dae4eb" : "#ebecd0",
              },
              squareStyles: styles,
              arrows: arrow
                ? [
                    {
                      startSquare: arrow.slice(0, 2),
                      endSquare: arrow.slice(2, 4),
                      color: quiz ? "#38a948cc" : "#d34b41b5",
                    },
                  ]
                : [],
              onPieceDrop: ({ sourceSquare, targetSquare }) =>
                play(sourceSquare, targetSquare),
              onSquareClick: ({ square }) => {
                if (from && play(from, square)) return;
                select(
                  board.get(square as any)?.color === board.turn() &&
                    from !== square
                    ? square
                    : "",
                );
              },
            }}
          />
          {row && !extra.length && !quiz && (
            <div className="marker" style={coord(move.to)}>
              <Badge tag={row.tag} />
            </div>
          )}
        </div>
        {person(flip)}
        <div className="tools">
          {[
            [FlipVertical2, "Перевернуть", () => setFlip(!flip)],
            [ChevronFirst, "В начало", () => jump(0)],
            [ChevronLeft, "Назад", () => jump(pos - 1)],
            [
              run ? Pause : Play,
              "Воспроизведение",
              () => {
                if (pos === end) view(0);
                setRun(!run);
              },
            ],
            [ChevronRight, "Вперёд", () => jump(pos + 1)],
            [ChevronLast, "В конец", () => jump(end)],
            [muted ? VolumeX : Volume2, "Звук", setMute],
          ].map(([I, t, f]: any) => (
            <button title={t} key={t} onClick={f}>
              <I size={22} />
            </button>
          ))}
        </div>
      </section>
      <section className="panel">
        <div className="tabs">
          {["Ходы", "Отчёт", "Анализ"].map((s, i) => (
            <button
              key={s}
              className={tab === i ? "active" : ""}
              onClick={() => setTab(i)}
            >
              {s}
            </button>
          ))}
        </div>
        {busy(g) && (
          <div
            className="progress"
            style={{
              background:
                "linear-gradient(90deg,#547237 " + g.progress + "%,#41413c 0)",
            }}
          >
            Stockfish · {g.progress}%
          </div>
        )}
        {g.progress < 0 && (
          <button className="primary" onClick={() => refresh(level)}>
            {g.progress === -2 ? "Повторить анализ" : "Начать анализ"}
          </button>
        )}
        {tab === 0 ? (
          <>
            <div className="coach">
              <Levy
                shot={shot}
                flip={flip}
                boardRef={boardRef}
                angry={
                  !quiz &&
                  !extra.length &&
                  (pos - 1) % 2 === player(g, owner) &&
                  ["mistake", "blunder", "miss"].includes(row?.tag)
                }
              />
              <div className="bubble">
                {extra.length ? (
                  <>
                    <b>Свой вариант</b>
                    <p>{extra.join(" ")}</p>
                    <button onClick={() => branch(extra.slice(0, -1))}>
                      Отменить ход
                    </button>{" "}
                    <button onClick={() => jump(pos)}>К партии</button>
                  </>
                ) : quiz ? (
                  <>
                    <b>Найди лучший ход за {pos % 2 ? "белых" : "чёрных"}</b>
                    <p>{tip}</p>
                    <button onClick={() => show(true)}>Подсказка</button>{" "}
                    <button onClick={() => jump(pos)}>Ответ</button>
                  </>
                ) : row ? (
                  <>
                    <strong style={{ color: note[2] }}>
                      <Badge tag={row.tag} />
                      {move.san} · {note[1]}
                    </strong>
                    <p>
                      {tip} {row.note}
                    </p>
                  </>
                ) : (
                  <>
                    <b>{move?.san || "Начало партии"}</b>
                    <p>
                      {g.opening || "Стандартные шахматы"} ·{" "}
                      {g.date.slice(0, 10)}
                    </p>
                  </>
                )}
              </div>
            </div>
            {row && !quiz && !extra.length && (
              <div className="best">
                <button
                  onClick={() => {
                    retry();
                    show(true);
                  }}
                >
                  <Lightbulb size={17} />
                  Лучший ход <b>{row.best}</b>
                </button>
                <button title="Попробовать снова" onClick={retry}>
                  <RotateCcw size={16} />
                </button>
              </div>
            )}
            {!quiz && (
              <>
                <div className="opening">
                  <BookOpen size={17} />
                  {g.opening || "Запись партии"}
                </div>
                <div ref={list} className="moves">
                  {history.map((m, i) =>
                    i % 2 ? null : (
                      <div key={i}>
                        <small>{i / 2 + 1}.</small>
                        {[i, i + 1].map(
                          (j) =>
                            history[j] && (
                              <button
                                key={j}
                                className={pos === j + 1 ? "chosen" : ""}
                                onClick={() => jump(j + 1)}
                              >
                                {history[j].san}
                                <Badge tag={g.rows[j]?.tag} />
                              </button>
                            ),
                        )}
                      </div>
                    ),
                  )}
                </div>
                {g.rows.length > 0 && (
                  <div className="chart">
                    <Graph
                      values={[0, ...g.rows.map((r) => r.score)]}
                      index={pos}
                      onPick={jump}
                    />
                  </div>
                )}
              </>
            )}
            <button
              className="primary next"
              onClick={() => {
                const n = g.rows.findIndex(
                  (r, i) =>
                    i >= pos &&
                    [
                      "inaccuracy",
                      "miss",
                      "mistake",
                      "blunder",
                      "great",
                      "brilliant",
                    ].includes(r.tag),
                );
                if (n < 0) setTab(1);
                else jump(n + 1);
              }}
            >
              {pos >= end ? "Смотреть отчёт" : "Следующий момент"}
              <ArrowRight size={19} />
            </button>
          </>
        ) : (
          <div className="details">
            {tab === 1 ? (
              <>
                <h3>Точность игры</h3>
                <div className="triple">
                  <b>Категория</b>
                  <b>Белые</b>
                  <b>Чёрные</b>
                </div>
                <div className="triple">
                  <b>Точность</b>
                  <strong>{accuracy(0)}</strong>
                  <strong>{accuracy(1)}</strong>
                </div>
                {Object.keys(tags).map((k) => (
                  <div key={k} className="triple">
                    <span>
                      <Badge tag={k} />
                      {tags[k][1]}
                    </span>
                    {[0, 1].map((s) => (
                      <button
                        key={s}
                        onClick={() => {
                          const i = g.rows.findIndex(
                            (r, i) => s === i % 2 && r.tag === k,
                          );
                          if (i >= 0) {
                            jump(i + 1);
                            setTab(0);
                          }
                        }}
                      >
                        {
                          g.rows.filter((r, i) => s === i % 2 && r.tag === k)
                            .length
                        }
                      </button>
                    ))}
                  </div>
                ))}
                <p>Результат · {g.result}</p>
                {critical?.acc < 86 && (
                  <>
                    <h3>Главная ошибка · {history[critical.i].san}</h3>
                    <p>{critical.note}</p>
                    <button
                      onClick={() => {
                        jump(critical.i + 1);
                        setTab(0);
                      }}
                    >
                      К позиции
                    </button>
                  </>
                )}
                <button onClick={() => go(4)}>К тренировкам</button>
              </>
            ) : (
              <>
                <h3>Stockfish</h3>
                <select
                  value={level}
                  onChange={(e) => setLevel(+e.target.value)}
                >
                  {modes.map((m, i) => (
                    <option value={i} key={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <button
                  className="primary"
                  disabled={busy(g) || (g.progress === 100 && level <= g.level)}
                  onClick={() => refresh(level)}
                >
                  Запустить анализ
                </button>
                {row && (
                  <>
                    <h3>Лучшее продолжение</h3>
                    <p>{row.line.join(" ")}</p>
                    <h3>После {move.san}</h3>
                    <p>{row.played.join(" ")}</p>
                    <p>{row.note}</p>
                    <button onClick={retry}>Решить самостоятельно</button>
                  </>
                )}
                <p>
                  Можно двигать фигуры на доске и рисовать стрелки правой
                  кнопкой мыши.
                </p>
                <a
                  download={g.id + ".pgn"}
                  href={
                    "data:text/plain;charset=utf-8," + encodeURIComponent(g.pgn)
                  }
                >
                  <Download /> Скачать PGN
                </a>
                {g.url && (
                  <a href={g.url} target="_blank" rel="noreferrer">
                    <ExternalLink /> Chess.com
                  </a>
                )}
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
function App() {
  const [owner, setOwner] = state(ls.owner || "demo"),
    [page, setPage] = state(ls.owner && ls.owner !== "demo" ? 0 : 3),
    [modal, open] = state(""),
    [menu, toggle] = state(false),
    [data, update] = state<any>({ games: [], profile: {} }),
    [g, game] = state<any>(),
    [error, warn] = state(""),
    [train, task] = state<number | null>(null),
    [nick, name] = state(""),
    [pgn, write] = state(""),
    [search, find] = state(""),
    [mode, filter] = state(""),
    [days, period] = state(0),
    [color, side] = state(""),
    [outcome, out] = state(""),
    [fav, star] = state(false),
    [limit, more] = state(40),
    [minAcc, precision] = state(0),
    [tag, mark] = state(""),
    [theme, paint] = state(ls.theme === "1"),
    [muted, mute] = state(ls.mute === "1");
  const load = async () => {
    const d = await api("list/" + owner);
    if (ls.owner === owner) update(d);
    return d;
  };
  function go(i: number) {
    setPage(i);
    toggle(false);
    open("");
    warn("");
  }
  function change(n: string) {
    open("");
    ls.owner = n;
    setOwner(n);
    find("");
    filter("");
    period(0);
    side("");
    out("");
    star(false);
    mark("");
    precision(0);
    if (owner !== n) {
      game(null);
      update({ games: [], profile: {} });
    }
    go(n === "demo" ? 3 : 0);
  }
  async function select(id: string, q: number | null = null) {
    const current = await api("game/" + id);
    game(current);
    task(q);
    go(3);
    window.scrollTo(0, 0);
  }
  async function sync(n: string) {
    const k = await api("sync/" + n, {});
    ls.profiles = JSON.stringify([
      ...new Set([...JSON.parse(ls.profiles || "[]"), k]),
    ]);
    if (k !== owner) change(k);
    else {
      open("");
      load();
    }
  }
  effect(() => {
    const fail = (e: PromiseRejectionEvent) => {
      warn(e.reason.message);
      e.preventDefault();
    };
    window.addEventListener("unhandledrejection", fail);
    return () => window.removeEventListener("unhandledrejection", fail);
  }, []);
  effect(() => {
    ls.owner = owner;
    let active = true,
      t;
    async function poll() {
      try {
        const d = await api("list/" + owner);
        if (!active) return;
        update(d);
        if (!g && d.games.length) {
          const first = await api("game/" + d.games[0].id);
          if (active) {
            task(null);
            game(first);
          }
        }
        const current = d.games.find((x) => x.id === g?.id);
        if (current && current.progress !== g.progress) {
          const fresh = await api("game/" + g.id);
          if (active) game(fresh);
        }
        if (
          !["demo", "local"].includes(owner) &&
          d.updated &&
          Date.now() / 1000 - d.updated > 21600 &&
          !d.status.startsWith("Загрузка")
        )
          await api("sync/" + owner, {});
      } catch (e) {
        if (active) warn(e.message);
      } finally {
        if (active)
          t = setTimeout(
            poll,
            busy(g) ||
              data.status?.startsWith("Загрузка") ||
              data.games.some(busy)
              ? 1600
              : 60000,
          );
      }
    }
    poll();
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [
    owner,
    g?.id,
    busy(g),
    !!data.status?.startsWith("Загрузка"),
    data.games.some(busy),
  ]);
  const all = data.games;
  const games = all.filter(
    (x) =>
      (!mode || x.mode === mode) &&
      (!days || Date.parse(x.date) > Date.now() - 86400000 * days),
  );
  const filtered = games.filter(
    (x) =>
      (x.white + " " + x.black + " " + x.opening)
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (!color || +color === player(x, owner)) &&
      (!outcome || outcome === result(x, owner)) &&
      (!minAcc || x.metrics[player(x, owner)]?.acc >= minAcc) &&
      (!fav || x.favorite) &&
      (!tag || x.metrics[player(x, owner)]?.tags.includes(tag)),
  );
  const ratings = games
    .map((x) => Number(player(x, owner) ? x.br : x.wr))
    .filter((x) => x > 0)
    .reverse();
  const metrics = games.map((x) => x.metrics[player(x, owner)]).filter(Boolean);
  const wins = games.filter((x) => result(x, owner) === "Победа").length;
  const tasks = games.flatMap((x) =>
    (x.metrics[player(x, owner)]?.tags || []).flatMap((k, i) =>
      ["inaccuracy", "mistake", "miss", "blunder"].includes(k)
        ? [{ x, k, n: 2 * i + player(x, owner) + 1 }]
        : [],
    ),
  );
  const streak = (s: string) => {
    let max = 0,
      n = 0;
    for (const x of games) {
      n = result(x, owner) === s ? n + 1 : 0;
      max = Math.max(max, n);
    }
    return max;
  };
  const opponents = games
    .map((x) => Number(player(x, owner) ? x.wr : x.br))
    .filter((n) => n > 0);
  const label =
    owner === "demo" ? "Демо-режим" : owner === "local" ? "Мои PGN" : owner;
  const profile = data.profile.person;
  const controls = (
    <div className="flex">
      <select value={mode} onChange={(e) => filter(e.target.value)}>
        <option value="">Все режимы</option>
        {Array.from(new Set<string>(all.map((x) => x.mode))).map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
      <select value={days} onChange={(e) => period(+e.target.value)}>
        {[0, 1, 7, 30, 90, 365].map((n) => (
          <option key={n} value={n}>
            {n ? n + " дн." : "Всё время"}
          </option>
        ))}
      </select>
    </div>
  );
  function rows(arr: any[]) {
    return arr.length ? (
      arr.map((x) => (
        <div className="game" key={x.id}>
          <button
            title="Избранное"
            onClick={async () => {
              await api("game/" + x.id + "/favorite", {});
              load();
            }}
          >
            <Star size={18} fill={x.favorite ? "#f9c54e" : "none"} />
          </button>
          <button className="grow" onClick={() => select(x.id)}>
            <span>
              <b>
                {x.white} — {x.black}
              </b>
              <small>
                {x.date.slice(0, 10)} · {x.mode} · {x.opening}
              </small>
            </span>
            <b className={result(x, owner) === "Победа" ? "green" : ""}>
              {result(x, owner)}
            </b>
            {x.metrics.length
              ? x.metrics[player(x, owner)].acc + "%"
              : busy(x)
                ? x.progress + "%"
                : "—"}
            <ChevronRight />
          </button>
        </div>
      ))
    ) : (
      <p>В этой выборке нет партий.</p>
    );
  }
  const settings = (
    <>
      <button
        onClick={() => {
          ls.theme = theme ? "0" : "1";
          paint(!theme);
        }}
      >
        Доска · {theme ? "Голубая" : "Зелёная"}
      </button>
      <button onClick={sound}>Звук · {muted ? "Выключен" : "Включён"}</button>
    </>
  );
  function sound() {
    ls.mute = muted ? "0" : "1";
    mute(!muted);
  }
  return (
    <>
      <aside className={menu ? "visible" : ""}>
        <div className="brand">
          <Logo />
          Chess<span>Vision</span>
        </div>
        <button className="account" onClick={() => open("Профиль")}>
          <div className="avatar">
            {profile?.avatar ? (
              <img src={profile.avatar} />
            ) : (
              <UserRoundPlus size={21} />
            )}
          </div>
          <div className="grow">
            <b>{label}</b>
            <small>Сменить профиль</small>
          </div>
          <ChevronRight size={16} />
        </button>
        <nav>
          {nav.map((n, i) => {
            const Icon = icons[i];
            return (
              <button
                key={i}
                onClick={() => go(i)}
                className={page === i ? "on" : ""}
              >
                <Icon size={21} />
                {n}
              </button>
            );
          })}
        </nav>
        <button className="connect" onClick={() => open("Профиль")}>
          <UserRoundPlus size={18} />
          Подключить профиль
        </button>
      </aside>
      {menu && <div className="veil" onClick={() => toggle(false)} />}
      <main>
        <header>
          <button className="hamb" onClick={() => toggle(true)}>
            <Menu />
          </button>
          <h1>{nav[page]}</h1>
          {owner === "demo" && <span className="pill">Демо</span>}
          <div className="grow" />
          <button title="Импорт PGN" onClick={() => open("Импорт PGN")}>
            <Upload size={17} />
            <span>Импорт PGN</span>
          </button>
          <button title="Профиль" onClick={() => open("Профиль")}>
            <UserRoundPlus size={18} />
          </button>
        </header>
        {data.status && (
          <div className="status">
            {data.status}{" "}
            <button onClick={() => sync(owner)}>
              <RefreshCw size={15} /> Обновить
            </button>
          </div>
        )}
        {page === 3 ? (
          g ? (
            <Review
              key={g.id + "-" + train}
              {...{ g, owner, go, train, theme, muted, setMute: sound }}
              refresh={async (l) => {
                await api("game/" + g.id + "/analyze?level=" + l, {});
                game(await api("game/" + g.id));
                load();
              }}
            />
          ) : (
            <div className="card">
              Нет загруженной партии. Выбери профиль или импортируй PGN.
            </div>
          )
        ) : (
          <>
            {page !== 6 && controls}
            {page < 2 && (
              <>
                <div className="cards">
                  {[
                    ["Партии", games.length],
                    ["Победы", pct(wins, games.length)],
                    ["Точность", avg(metrics.map((m) => m.acc))],
                    [
                      "Зевки",
                      metrics.length
                        ? tasks.filter((t) => t.k === "blunder").length
                        : "—",
                    ],
                  ].map(([s, n]) => (
                    <article key={s}>
                      {s}
                      <h2>{n}</h2>
                    </article>
                  ))}
                </div>
                {profile && (
                  <div className="card">
                    <h2>{profile.username}</h2>
                    <div className="flex">
                      {["rapid", "blitz", "bullet", "daily"].map((x) => {
                        const stat = data.profile.stats["chess_" + x];
                        return (
                          stat && (
                            <article key={x}>
                              {x}
                              <h3>
                                {stat.last?.rating} · рекорд {stat.best?.rating}
                              </h3>
                            </article>
                          )
                        );
                      })}
                    </div>
                  </div>
                )}
                <div className="card">
                  <h3>Рейтинг {mode || "по всем режимам"}</h3>
                  {ratings.length > 1 ? (
                    <>
                      <Graph values={ratings} rating />
                      <p>
                        {ratings[0]} → {ratings.at(-1)} · максимум{" "}
                        {Math.max(...ratings)}
                      </p>
                    </>
                  ) : (
                    <p>Для графика нужны хотя бы две партии с рейтингом.</p>
                  )}
                </div>
                {page === 1 && (
                  <div className="card">
                    <h3>Результаты</h3>
                    {["Победа", "Ничья", "Поражение"].map((s) => (
                      <p key={s}>
                        {s} ·{" "}
                        {games.filter((x) => result(x, owner) === s).length}
                      </p>
                    ))}
                    {["Белые", "Чёрные"].map((s, i) => {
                      const a = games.filter((x) => player(x, owner) === i);
                      return (
                        <p key={s}>
                          {s} ·{" "}
                          {pct(
                            a.filter((x) => result(x, owner) === "Победа")
                              .length,
                            a.length,
                          )}{" "}
                          побед из {a.length}
                        </p>
                      );
                    })}
                    <h3>Серии и соперники</h3>
                    <p>
                      Лучшая серия побед · {streak("Победа")}
                      <br />
                      Самая длинная серия поражений · {streak("Поражение")}
                      <br />
                      Средний рейтинг соперников ·{" "}
                      {opponents.length
                        ? Math.round(
                            opponents.reduce((a, b) => a + b, 0) /
                              opponents.length,
                          )
                        : "—"}
                      <br />
                      Поражения по времени ·{" "}
                      {
                        games.filter(
                          (x) => x.reason[player(x, owner)] === "timeout",
                        ).length
                      }
                    </p>
                    <h3>Точность по стадиям</h3>
                    {["Дебют", "Миттельшпиль", "Эндшпиль"].map((s, i) => (
                      <p key={s}>
                        {s} ·{" "}
                        {avg(
                          metrics
                            .map((m) => m.phases?.[i])
                            .filter((n) => n != null),
                        )}
                      </p>
                    ))}
                    {metrics.length > 1 && (
                      <>
                        <h3>Динамика точности</h3>
                        <Graph
                          rating
                          values={metrics.map((x) => x.acc).reverse()}
                        />
                      </>
                    )}
                    <h3>Качество ходов · {metrics.length} разборов</h3>
                    {Object.keys(tags).map((k) => (
                      <p key={k}>
                        <Badge tag={k} />
                        {tags[k][1]} ·{" "}
                        {metrics.reduce(
                          (n, m) => n + m.tags.filter((t) => t === k).length,
                          0,
                        )}
                      </p>
                    ))}
                  </div>
                )}
                <div className="card">
                  <h3>Последние партии</h3>
                  {rows(games.slice(0, 5))}
                  <button onClick={() => go(2)}>
                    Вся история <ArrowRight size={16} />
                  </button>
                </div>
              </>
            )}
            {page === 2 && (
              <div className="card">
                <div className="flex">
                  <input
                    placeholder="Игрок или дебют"
                    value={search}
                    onChange={(e) => find(e.target.value)}
                  />
                  <select value={color} onChange={(e) => side(e.target.value)}>
                    <option value="">Оба цвета</option>
                    <option value="0">Белые</option>
                    <option value="1">Чёрные</option>
                  </select>
                  <select value={outcome} onChange={(e) => out(e.target.value)}>
                    <option value="">Все результаты</option>
                    <option>Победа</option>
                    <option>Поражение</option>
                    <option>Ничья</option>
                  </select>
                  <select
                    value={minAcc}
                    onChange={(e) => precision(+e.target.value)}
                  >
                    <option value={0}>Любая точность</option>
                    {[50, 60, 70, 80, 90].map((n) => (
                      <option key={n} value={n}>
                        От {n}%
                      </option>
                    ))}
                  </select>
                  <select value={tag} onChange={(e) => mark(e.target.value)}>
                    <option value="">Все ходы</option>
                    {Object.keys(tags).map((k) => (
                      <option value={k} key={k}>
                        {tags[k][1]}
                      </option>
                    ))}
                  </select>
                  <button onClick={() => star(!fav)}>
                    <Star fill={fav ? "gold" : "none"} />
                  </button>
                  <button
                    disabled={!filtered.length}
                    onClick={async () => {
                      for (const x of filtered.slice(0, limit))
                        if (x.progress < 0)
                          await api("game/" + x.id + "/analyze?level=0", {});
                      load();
                    }}
                  >
                    Разобрать видимые ({Math.min(filtered.length, limit)})
                  </button>
                </div>
                {rows(filtered.slice(0, limit))}
                {filtered.length > limit && (
                  <button onClick={() => more(limit + 40)}>Показать ещё</button>
                )}
              </div>
            )}
            {page === 4 && (
              <div className="card">
                <h2>Работа над ошибками</h2>
                <p>
                  Позиции из твоих разборов. В демо и PGN задачи даются за
                  белых.
                </p>
                {!tasks.length && (
                  <button onClick={() => go(2)}>Разобрать партии</button>
                )}
                {tasks.map(({ x, k, n }) => (
                  <div className="game" key={x.id + n}>
                    <button onClick={() => select(x.id, n)}>
                      <Badge tag={k} />
                      {x.white} — {x.black} · ход {Math.ceil(n / 2)}{" "}
                      {ls["solved" + x.id + n] && <Check />}
                    </button>
                  </div>
                ))}
              </div>
            )}
            {page === 5 && (
              <div className="card">
                <h3>Дебютный репертуар</h3>
                {Array.from(new Set<string>(games.map((x) => x.opening))).map(
                  (k) => {
                    const a = games.filter((x) => x.opening === k);
                    return (
                      <div key={k} className="game">
                        <button
                          onClick={() => {
                            find(k);
                            go(2);
                          }}
                        >
                          {k || "Без названия"} · {a.length} партий ·{" "}
                          {pct(
                            a.filter((x) => result(x, owner) === "Победа")
                              .length,
                            a.length,
                          )}{" "}
                          побед
                        </button>
                      </div>
                    );
                  },
                )}
              </div>
            )}
            {page === 6 && (
              <div className="card">
                <h3>Отображение</h3>
                <div className="flex">{settings}</div>
                <h3>Локальная библиотека</h3>
                <p>
                  Публичные профили доступны всем пользователям этого
                  экземпляра. В PGN и демо статистика считается за белых.
                </p>
                <button onClick={() => open("Профиль")}>Выбрать профиль</button>
              </div>
            )}
          </>
        )}
      </main>
      {modal && (
        <div className="overlay" onClick={() => open("")}>
          <dialog open onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => open("")}>
              <X />
            </button>
            <h2>{modal}</h2>
            {modal === "Профиль" ? (
              <>
                <p>
                  Укажи ник на Chess.com для загрузки публичных партий. Пароль
                  не нужен.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sync(nick.trim());
                  }}
                >
                  <input
                    required
                    placeholder="Никнейм Chess.com"
                    value={nick}
                    onChange={(e) => name(e.target.value)}
                  />
                  <button className="primary">Подключить</button>
                </form>
                <h3>Библиотека</h3>
                <div className="flex">
                  {["demo", "local", ...JSON.parse(ls.profiles || "[]")].map(
                    (n) => (
                      <button key={n} onClick={() => change(n)}>
                        {n === "demo" ? "Демо" : n === "local" ? "Мои PGN" : n}
                      </button>
                    ),
                  )}
                </div>
              </>
            ) : (
              <>
                <input
                  type="file"
                  accept=".pgn,.txt"
                  onChange={async (e) => write(await e.target.files[0].text())}
                />
                <textarea
                  placeholder="Вставь PGN завершённой партии"
                  value={pgn}
                  onChange={(e) => write(e.target.value)}
                />
                <button
                  className="primary"
                  disabled={!pgn}
                  onClick={async () => {
                    const ids = await api("import", { pgn });
                    change("local");
                    if (owner === "local") await load();
                    await select(ids[0]);
                    write("");
                  }}
                >
                  Импортировать
                </button>
              </>
            )}
          </dialog>
        </div>
      )}
      {error && (
        <button className="error" onClick={() => warn("")}>
          {error}
          <X />
        </button>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
