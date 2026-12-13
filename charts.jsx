import React, { useState } from "react";
import {
  methods,
  keys,
  indicators,
  groups,
  palette,
  color,
  fmt,
  value,
  title,
  join,
  mean,
  abbreviations as ab,
  Picker,
  GridTable,
} from "./shared";
import ward from "./ward.json";

const fields = Object.keys(ab);
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const stat = (data, k) => data.descriptive.find((s) => s.Variabel === k);
export const z = (data, r, k) => (r[k] - stat(data, k).Mean) / stat(data, k).SD;
const members = (data, m, c) => data.rows.filter((r) => r[keys[m]] === c);
const ink = "#191915";
const paint = (r, m) => color(m, r[keys[m]]);
const ticks = (low, high, n = 4) =>
  seq(n + 1).map((i) => low + ((high - low) * i) / n);
const scale = (a, b, x, y) => (v) => x + ((v - a) / (b - a)) * (y - x);
function Chart({ children, h = 350, label }) {
  return (
    <>
      <small className="swipe">
        Geser grafik ke samping untuk melihat seluruh sumbu →
      </small>
      <div className="figure" tabIndex={0} aria-label={label}>
        <svg aria-label={label} viewBox={"0 0 840 " + h}>
          {children}
        </svg>
      </div>
    </>
  );
}
function Tabs({ items, pick, current }) {
  return (
    <div className="chart-tabs">
      {items.map((s, i) => (
        <button key={s} aria-pressed={current === i} onClick={() => pick(i)}>
          {s}
        </button>
      ))}
    </div>
  );
}
function Gallery({ heading, views, m }) {
  const [i, set] = useState(0);
  const [large, expand] = useState(false);
  return (
    <article
      className={"panel paper gallery" + (large ? " enlarged" : "")}
      onKeyDown={(e) => {
        if (e.key === "Escape") expand(false);
      }}
    >
      <div className="bar">
        <h3>
          {i === 2 && views["Hubungan indikator"]
            ? "Hubungan dua indikator"
            : heading}
        </h3>
        <button
          className="expand"
          aria-pressed={large}
          onClick={() => expand(!large)}
        >
          {large ? "Perkecil" : "Perbesar"}
        </button>
      </div>
      <Tabs items={Object.keys(views)} pick={set} current={i} />
      {Object.values(views)[i]}
      {m != null && Object.keys(views)[i] !== "Atlas indikator" && (
        <div className="chart-key">
          {methods[m]}{" "}
          {groups.map((c) => (
            <span key={c}>
              <i style={{ background: color(m, c) }} />C{c}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
function Field({ label, k, set }) {
  return (
    <Picker label={label} value={k} onChange={(e) => set(e.target.value)}>
      {fields.map((f) => (
        <option key={f} value={f}>
          {ab[f]} · {indicators[f][0]}
        </option>
      ))}
    </Picker>
  );
}
function Point({ r, m, open, x, y, info }) {
  return (
    <circle
      className="datum"
      cx={x}
      cy={y}
      r="6"
      fill={paint(r, m)}
      stroke={ink}
      onClick={() => open(r)}
    >
      <title>
        {title(r.Provinsi)} · C{r[keys[m]]} · {info}
      </title>
    </circle>
  );
}
function Distribution({ data, m, indicator: k, open, violin = false }) {
  const { Minimum: a, Maksimum: b, Mean, Median, SD } = stat(data, k);
  const x = scale(a, b, 82, 766),
    y = scale(a, b, 288, 42);
  const bins = seq(7).map(() => []);
  data.rows.forEach((r) =>
    bins[Math.min(6, Math.floor(((r[k] - a) * 7) / (b - a)))].push(r),
  );
  const dy = 230 / Math.max(...bins.map((bin) => bin.length));
  const number = (n) => fmt(n, k === "gk_sep24" ? 0 : 2);
  return (
    <>
      <p>
        {violin
          ? "Lebar menunjukkan kepadatan perkiraan. Setiap titik mewakili satu provinsi. Garis hitam menunjukkan median klaster. Baca kelompok kecil dengan hati-hati."
          : "Tinggi batang menunjukkan jumlah provinsi dalam tujuh interval. Garis titik menandai median " +
            value(Median, k) +
            "."}{" "}
        Garis putus-putus menandai rerata 38 provinsi sebesar{" "}
        <b>{value(Mean, k)}</b>.
      </p>
      <Chart label={indicators[k][0]}>
        {violin ? (
          <>
            {ticks(a, b).map((t) => (
              <g key={t}>
                <path d={"M82 " + y(t) + "H820"} stroke="#ddd" />
                <text x="40" y={y(t) + 4}>
                  {number(t)}
                </text>
              </g>
            ))}
            {groups.map((c) => {
              const rows = members(data, m, c).sort((l, r) => l[k] - r[k]),
                cx = 165 + (c - 1) * 185,
                n = rows.length;
              const med =
                (rows[Math.floor(n / 2)][k] +
                  rows[Math.floor((n - 1) / 2)][k]) /
                2;
              const bw = SD * 1.06 * n ** -0.2;
              const curve = ticks(a, b, 90).map((t) => [
                y(t),
                rows.reduce(
                  (s, r) => s + Math.exp(-0.5 * ((t - r[k]) / bw) ** 2),
                  0,
                ),
              ]);
              const max = Math.max(...curve.map((p) => p[1]));
              const side = (sign) =>
                curve.map(([v, d]) => [cx + (sign * 72 * d) / max, v]);
              const placed = [];
              return (
                <g key={c}>
                  <polygon
                    points={[...side(1), ...side(-1).reverse()].join(" ")}
                    fill={color(m, c)}
                    fillOpacity=".36"
                    stroke={ink}
                  />
                  <path
                    d={"M" + (cx - 55) + " " + y(med) + "h110"}
                    stroke={ink}
                    strokeWidth="3"
                  />
                  <text x={cx} y="21">
                    {number(med)}
                  </text>
                  <text x={cx} y="323">
                    C{c} · n = {n}
                  </text>
                  {rows.map((r) => {
                    let j = 0,
                      dx = 0;
                    while (
                      placed.some(
                        ([px, py]) => Math.hypot(px - dx, py - y(r[k])) < 13,
                      )
                    ) {
                      j++;
                      dx = Math.ceil(j / 2) * 13 * (j % 2 ? 1 : -1);
                    }
                    placed.push([dx, y(r[k])]);
                    return (
                      <Point
                        key={r.Provinsi}
                        {...{ r, m, open }}
                        x={cx + dx}
                        y={y(r[k])}
                        info={value(r[k], k)}
                      />
                    );
                  })}
                </g>
              );
            })}
            <path
              d={"M82 " + y(Mean) + "H820"}
              stroke={ink}
              strokeDasharray="7 5"
            />
          </>
        ) : (
          <>
            {bins.map((bin, i) => {
              let top = 288;
              return (
                <g key={i}>
                  {groups.map((c) => {
                    const part = bin.filter((r) => r[keys[m]] === c),
                      height = dy * part.length;
                    top -= height;
                    return (
                      <rect
                        key={c}
                        x={84 + (i * 684) / 7}
                        y={top}
                        width="94"
                        height={height}
                        fill={color(m, c)}
                        stroke={ink}
                      >
                        <title>
                          C{c} · {part.length} · {join(part)}
                        </title>
                      </rect>
                    );
                  })}
                  <text x={131 + (i * 684) / 7} y={top - 11}>
                    {bin.length}
                  </text>
                </g>
              );
            })}
            {ticks(a, b, 7).map((v) => (
              <text key={v} x={x(v)} y="314">
                {number(v)}
              </text>
            ))}
            {[Mean, Median].map((v, i) => (
              <path
                key={i}
                d={"M" + x(v) + " 20V290"}
                stroke={ink}
                strokeWidth="2"
                strokeDasharray={i ? "2 4" : "8 4"}
              />
            ))}
          </>
        )}
      </Chart>
    </>
  );
}
function Scatter({ data, m, open }) {
  const [[a, b], set] = useState(["rls_24", "informal_24"]);
  const A = stat(data, a),
    B = stat(data, b);
  const x = scale(A.Minimum, A.Maksimum, 110, 770),
    y = scale(B.Minimum, B.Maksimum, 285, 24);
  const r = data.correlation[fields.indexOf(a)][fields.indexOf(b)],
    slope = (r * B.SD) / A.SD;
  const fit = (v) => B.Mean + slope * (v - A.Mean);
  return (
    <>
      <div className="axes">
        <Field label="Sumbu X" k={a} set={(k) => set([k, k === b ? a : b])} />
        <Field label="Sumbu Y" k={b} set={(k) => set([k, k === a ? b : a])} />
      </div>
      <p>
        Pearson <b>r = {fmt(r, 3)}</b> · R² = {fmt(r * r, 3)} · ŷ ={" "}
        {fmt(fit(0), 3)} {slope < 0 ? "−" : "+"} {fmt(Math.abs(slope), 6)} x.
        Pilih titik untuk melihat profil provinsi.
      </p>
      <Chart label={ab[a] + " dan " + ab[b]}>
        {ticks(B.Minimum, B.Maksimum).map((t) => (
          <g key={t}>
            <text x="55" y={y(t) + 4}>
              {fmt(t, b === "gk_sep24" ? 0 : 2)}
            </text>
            <path d={"M100 " + y(t) + "H790"} stroke="#ddd" />
          </g>
        ))}
        {ticks(A.Minimum, A.Maksimum).map((t) => (
          <text key={t} x={x(t)} y="315">
            {fmt(t, a === "gk_sep24" ? 0 : 2)}
          </text>
        ))}
        <clipPath id="ols">
          <rect x="100" y="14" width="690" height="280" />
        </clipPath>
        <line
          clipPath="url(#ols)"
          x1="110"
          x2="770"
          y1={y(fit(A.Minimum))}
          y2={y(fit(A.Maksimum))}
          stroke={ink}
          strokeWidth="2"
          strokeDasharray="7 5"
        />
        {data.rows.map((row) => (
          <Point
            key={row.Provinsi}
            {...{ m, open }}
            r={row}
            x={x(row[a])}
            y={y(row[b])}
            info={value(row[a], a) + " / " + value(row[b], b)}
          />
        ))}
      </Chart>
    </>
  );
}
export function ExploreCharts(props) {
  return (
    <Gallery
      heading={"Distribusi · " + indicators[props.indicator][0]}
      m={props.m}
      views={{
        Histogram: <Distribution {...props} />,
        "Violin & titik": <Distribution {...props} violin />,
        "Hubungan indikator": <Scatter {...props} />,
      }}
    />
  );
}

function Contributions({ data }) {
  const [pc, set] = useState(0);
  const [a, b] = data.eigen.map((e) => e.eigenvalue);
  const rows = data.loadings
    .map((l) => [
      ab[l.variable],
      100 *
        [l.PC1 ** 2, l.PC2 ** 2, (a * l.PC1 ** 2 + b * l.PC2 ** 2) / (a + b)][
          pc
        ],
    ])
    .sort((a, b) => b[1] - a[1]);
  return (
    <>
      <p>
        Garis putus-putus menunjukkan kontribusi merata (11,11%). Gabungan kedua
        komponen dibobot menurut nilai eigennya.
      </p>
      <Tabs items={["PC1", "PC2", "PC1 + PC2"]} current={pc} pick={set} />
      <Chart label="Kontribusi indikator">
        {rows.map(([name, n], i) => (
          <g key={name} transform={"translate(" + (60 + i * 90) + " 290)"}>
            <rect
              x="-31"
              y={-n * 9}
              width="62"
              height={n * 9}
              stroke={ink}
              fill={n > 100 / 9 ? palette[0] : "#eee"}
            />
            <text y={-n * 9 - 10}>{fmt(n, 1)}%</text>
            <text y="24">{name}</text>
          </g>
        ))}
        <path d="M15 190H825" stroke={ink} strokeDasharray="6 4" />
      </Chart>
    </>
  );
}
// Monotone chain in screen coordinates. Two provinces form a segment.
function boundary(points) {
  function half(sorted) {
    const path = [];
    for (const p of sorted) {
      while (path.length >= 2) {
        const [a, b] = path.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) > (b[1] - a[1]) * (p[0] - a[0]))
          break;
        path.pop();
      }
      path.push(p);
    }
    return path.slice(0, -1);
  }
  const sorted = points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return [...half(sorted), ...half(sorted.reverse())].join(" ");
}

export function ClusterBounds({ data, m, filter }) {
  return groups.map((c) => {
    const rows = members(data, m, c);
    const project = (r) => [570 + r.PC1 * 49, 176 - r.PC2 * 34];
    const [x, y] = project({ PC1: mean(rows, "PC1"), PC2: mean(rows, "PC2") });
    return (
      <g
        key={c}
        opacity={filter && filter !== c ? 0.15 : 1}
        pointerEvents="none"
      >
        <polygon
          points={boundary(rows.map(project))}
          stroke={color(m, c)}
          strokeWidth="4"
          fill={color(m, c)}
          fillOpacity=".2"
        />
        <path
          d={"M" + (x - 8) + " " + (y - 8) + "l16 16m0 -16l-16 16"}
          stroke={ink}
          strokeWidth="3"
        />
      </g>
    );
  });
}

function Scree({ data }) {
  const y = (v) => 298 - 2.55 * v;
  const pts = data.eigen.map((e, i) => [
    66 + 88 * i,
    y(e["cumulative.variance.percent"]),
  ]);
  return (
    <>
      <p>
        Batang menunjukkan persentase variasi setiap komponen. Garis hitam
        menunjukkan persentase kumulatif. Garis putus-putus menandai ambang
        Kaiser (nilai eigen 1).
      </p>
      <Chart label="Scree plot dan variasi kumulatif">
        {data.eigen.map((e, i) => {
          const [x, top] = pts[i],
            v = e["variance.percent"];
          return (
            <g key={i}>
              <rect
                x={x - 26}
                y={y(v)}
                width="52"
                height={298 - y(v)}
                fill={i < 2 ? palette[0] : "#ddd"}
                stroke={ink}
              >
                <title>λ = {fmt(e.eigenvalue, 3)}</title>
              </rect>
              <text x={x} y="320">
                PC{i + 1}
              </text>
              <text x={x} y="342">
                {fmt(v, 1)}%
              </text>
              <text x={x} y={top - 14}>
                {fmt(e["cumulative.variance.percent"], 1)}%
              </text>
            </g>
          );
        })}
        <polyline
          points={pts.join(" ")}
          fill="none"
          stroke={ink}
          strokeWidth="2"
        />
        {pts.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="5" fill={ink} />
        ))}
        <path
          d={"M20 " + y(100 / 9) + "H816"}
          stroke={ink}
          strokeDasharray="5 4"
        />
      </Chart>
    </>
  );
}

function Vectors({ data, m, open, circle }) {
  const x = circle ? 420 : 546,
    y = 203;
  return (
    <>
      <p>
        {circle
          ? "Panah panjang menunjukkan indikator yang terwakili dengan baik pada bidang PC1 dan PC2. Arah yang berdekatan menunjukkan hubungan positif pada bidang ini."
          : "Titik menunjukkan skor provinsi. Panah menunjukkan arah koefisien PCA dan diperbesar lima kali agar terbaca."}{" "}
        PC1 mendatar (49,80%), PC2 vertikal (20,58%).
      </p>
      <Chart h={414} label={circle ? "Lingkaran korelasi" : "Biplot"}>
        {circle && <circle cx={x} cy={y} r="173" fill="#faf8ef" stroke={ink} />}
        <path
          d={"M30 203H810M" + x + " 14V390"}
          stroke="#999"
          strokeDasharray="4 4"
        />
        {!circle &&
          data.rows.map((r) => (
            <Point
              {...{ r, m, open }}
              key={r.Provinsi}
              x={x + 57 * r.PC1}
              y={y - 57 * r.PC2}
              info={fmt(r.PC1) + " / " + fmt(r.PC2)}
            />
          ))}
        {data.loadings.map((l) => {
          const dx =
              l.PC1 *
              (circle ? 173 * Math.sqrt(data.eigen[0].eigenvalue) : 285),
            dy =
              -l.PC2 *
              (circle ? 173 * Math.sqrt(data.eigen[1].eigenvalue) : 285);
          return (
            <g key={l.variable}>
              <line
                x1={x}
                y1={y}
                x2={x + dx}
                y2={y + dy}
                stroke={ink}
                strokeWidth="2"
              />
              <path
                transform={
                  "translate(" +
                  (x + dx) +
                  " " +
                  (y + dy) +
                  ") rotate(" +
                  (Math.atan2(dy, dx) * 180) / Math.PI +
                  ")"
                }
                d="M0 0L-11 5V-5Z"
              />
              <text
                className="halo"
                x={x + dx + Math.sign(dx) * 22}
                y={y + dy + 4}
              >
                {ab[l.variable]}
                <title>{indicators[l.variable][0]}</title>
              </text>
            </g>
          );
        })}
      </Chart>
    </>
  );
}
function Metrics({ data }) {
  const [i, set] = useState(0),
    options = ["Silhouette", "DBI", "CHI"],
    k = options[i];
  const nums = data.metrics.map((t) => t[k]),
    lo = Math.min(...nums),
    hi = Math.max(...nums),
    y = scale(lo, hi, 278, 26);
  return (
    <>
      <p>
        {i === 1
          ? "Nilai lebih rendah lebih baik."
          : "Nilai lebih tinggi lebih baik."}{" "}
        Pita kuning menunjukkan k = 4. Titik yang bertumpuk memiliki nilai yang
        sama atau berdekatan.
      </p>
      <Tabs items={options} current={i} pick={set} />
      <Chart label={k}>
        <rect x="397" width="76" y="10" height="286" fill="#fff0be" />
        {ticks(lo, hi).map((v) => (
          <g key={v}>
            <text x="48" y={y(v) + 4}>
              {fmt(v, 3)}
            </text>
            <path d={"M95 " + y(v) + "H802"} stroke="#ddd" />
          </g>
        ))}
        {seq(5).map((j) => (
          <text key={j} x={105 + j * 165} y="317">
            k = {j + 2}
          </text>
        ))}
        {methods.map((name, j) => {
          const pts = data.metrics
            .filter((t) => t.Metode === "PCA + " + name)
            .map((t) => [105 + (t.k - 2) * 165, y(t[k]), t[k]]);
          return (
            <g key={name}>
              <polyline
                points={pts.map(([x, y]) => [x, y]).join(" ")}
                stroke={palette[j]}
                strokeWidth={6 - j * 1.5}
                strokeDasharray={["", "10 4", "4 3"][j]}
                fill="none"
              />
              {pts.map(([x, y, v]) => (
                <circle
                  key={x}
                  cx={x}
                  cy={y}
                  r={10 - 3 * j}
                  stroke={ink}
                  fill={palette[j]}
                >
                  <title>
                    {name} · {fmt(v, 4)}
                  </title>
                </circle>
              ))}
            </g>
          );
        })}
      </Chart>
      <div className="chart-key">
        {methods.map((s, j) => (
          <span key={s}>
            <i style={{ background: palette[j] }} />
            {s}
          </span>
        ))}
      </div>
    </>
  );
}
function Silhouette({ data, m, open }) {
  const rows = data.rows
    .map((r) => {
      const c = r[keys[m]];
      const dist = (g) => {
        const others = members(data, m, g).filter((t) => t !== r);
        return (
          others.reduce(
            (s, t) => s + Math.hypot(t.PC1 - r.PC1, t.PC2 - r.PC2),
            0,
          ) / others.length
        );
      };
      const a = dist(c),
        b = Math.min(...groups.filter((g) => g !== c).map(dist));
      return { r, c, s: (b - a) / Math.max(a, b) };
    })
    .sort((a, b) => a.c - b.c || b.s - a.s);
  const avg = mean(rows, "s");
  return (
    <>
      <p>
        Rerata Silhouette <b>{fmt(avg, 4)}</b>. Nilai mendekati nol menandakan
        provinsi yang dekat dengan batas kelompok.
      </p>
      <Chart h={880} label="Silhouette tiap provinsi">
        {rows.map(({ r, c, s }, j) => (
          <g
            className="datum"
            key={r.Provinsi}
            onClick={() => open(r)}
            transform={"translate(245 " + (24 + 22 * j) + ")"}
          >
            <text style={{ textAnchor: "end" }} x="-12" y="5">
              {title(r.Provinsi)} · C{c}
            </text>
            <rect
              x={Math.min(0, s * 635)}
              y="-8"
              width={Math.abs(s) * 635}
              height="16"
              stroke={ink}
              fill={color(m, c)}
            />
            <text x={s * 635 + 33} y="5">
              {fmt(s, 3)}
            </text>
          </g>
        ))}
        <path
          d={"M" + (245 + avg * 635) + " 10V863"}
          stroke={ink}
          strokeDasharray="5 4"
        />
      </Chart>
    </>
  );
}
function Tree({ data, open }) {
  const nodes = {},
    x = (v) => 232 + (v * 565) / ward.height.at(-1);
  ward.order.forEach((id, j) => {
    nodes[-id] = { x: 232, y: 26 + 22 * j, c: data.rows[id - 1].PCA_Ward };
  });
  const paths = ward.merge.map(([left, right], i) => {
    const a = nodes[left],
      b = nodes[right],
      c = a.c === b.c ? a.c : null;
    nodes[i + 1] = { x: x(ward.height[i]), y: (a.y + b.y) / 2, c };
    return (
      <path
        key={i}
        d={"M" + a.x + " " + a.y + "H" + nodes[i + 1].x + "V" + b.y + "H" + b.x}
        fill="none"
        strokeWidth="2.7"
        stroke={c ? color(2, c) : ink}
      />
    );
  });
  const cut = x((ward.height.at(-4) + ward.height.at(-3)) / 2);
  return (
    <>
      <p>
        Ward.D2 menggabungkan provinsi berdasarkan skor PC1 dan PC2. Garis
        putus-putus memotong pohon menjadi empat kelompok Ward.
      </p>
      <Chart h={890} label="Dendrogram Ward.D2">
        {paths}
        {ward.order.map((id) => {
          const r = data.rows[id - 1],
            { y, c } = nodes[-id];
          return (
            <g key={id} className="datum" onClick={() => open(r)}>
              <text x="211" y={y + 4} style={{ textAnchor: "end" }}>
                {title(r.Provinsi)} · C{c}
              </text>
              <circle cx="229" cy={y} r="5" stroke={ink} fill={color(2, c)} />
            </g>
          );
        })}
        <path d={"M" + cut + " 12V856"} stroke={ink} strokeDasharray="6 4" />
        {ticks(0, ward.height.at(-1)).map((v) => (
          <text key={v} x={x(v)} y="877">
            {fmt(v, 1)}
          </text>
        ))}
      </Chart>
    </>
  );
}

function Profiles({ data, m, open, mode }) {
  const [selected, set] = useState(data.rows.at(-1));
  const stats = fields.map((k) => {
    const scores = groups.map((c) =>
      z(data, { [k]: mean(members(data, m, c), k) }, k),
    );
    return { k, scores, range: Math.max(...scores) - Math.min(...scores) };
  });
  const polar = (j, v) => [
    420 + (v + 4) * 23 * Math.sin((j * 2 * Math.PI) / 9),
    209 - (v + 4) * 23 * Math.cos((j * 2 * Math.PI) / 9),
  ];
  const points = (r) =>
    fields.map((k, i) => [60 + 90 * i, 190 - 36 * z(data, r, k)]).join(" ");
  return (
    <>
      <p>
        Skor Z menunjukkan jarak dari rerata 38 provinsi dalam satuan simpangan
        baku.{" "}
        {
          [
            "Warna ungu menunjukkan nilai di bawah rerata dan kuning di atasnya.",
            "Urutan mengikuti selisih rerata tertinggi dan terendah antarklaster.",
            "Lingkaran tebal menandai rerata (Z = 0).",
            "Pilih satu provinsi untuk menebalkan garisnya.",
          ][mode]
        }
      </p>
      {mode === 3 && (
        <Picker
          label="Sorot provinsi"
          value={selected.Provinsi}
          onChange={(e) =>
            set(data.rows.find((r) => r.Provinsi === e.target.value))
          }
        >
          {data.rows.map((r) => (
            <option key={r.Provinsi} value={r.Provinsi}>
              {title(r.Provinsi)}
            </option>
          ))}
        </Picker>
      )}
      <Chart label="Profil skor Z" h={[254, 404, 416, 400][mode]}>
        {mode === 0 && (
          <>
            {groups.map((c) => (
              <text key={c} x="49" y={79 + 48 * (c - 1)}>
                C{c} ({members(data, m, c).length})
              </text>
            ))}
            {stats.map(({ k, scores }, i) => (
              <g transform={"translate(" + (142 + i * 76) + " 0)"} key={k}>
                <text y="31">{ab[k]}</text>
                {scores.map((s, j) => (
                  <g key={j}>
                    <rect
                      x="-37"
                      y={52 + 48 * j}
                      width="73"
                      height="45"
                      fill={s < 0 ? palette[1] : palette[3]}
                      fillOpacity={Math.abs(s) / 3.4}
                      stroke="#ccc"
                    />
                    <text y={79 + 48 * j}>{fmt(s)}</text>
                  </g>
                ))}
              </g>
            ))}
          </>
        )}
        {mode === 1 && (
          <>
            {ticks(-3, 3, 6).map((v) => (
              <g key={v}>
                <path
                  d={"M" + (413 + v * 88) + " 32V385"}
                  stroke={v ? "#ddd" : ink}
                />
                <text x={413 + v * 88} y="21">
                  {v}
                </text>
              </g>
            ))}
            <text x="784" y="21">
              Rentang
            </text>
            {stats
              .sort((a, b) => b.range - a.range)
              .map(({ k, scores, range }, i) => (
                <g key={k} transform={"translate(0 " + (53 + i * 39) + ")"}>
                  <text x="39" y="5">
                    {ab[k]}
                  </text>
                  <rect
                    x={413 + 88 * Math.min(...scores)}
                    width={range * 88}
                    y="-5"
                    height="10"
                    fill="#deded8"
                  />
                  <text x="784" y="5">
                    {fmt(range)}
                  </text>
                  {scores.map((s, j) => (
                    <circle
                      key={j}
                      cx={413 + 88 * s}
                      cy={j * 5 - 7}
                      r="7"
                      stroke={ink}
                      fill={color(m, j + 1)}
                    >
                      <title>
                        C{j + 1} · {fmt(s)}
                      </title>
                    </circle>
                  ))}
                </g>
              ))}
          </>
        )}
        {mode === 2 && (
          <>
            {ticks(-3, 3, 6).map((v) => (
              <g key={v}>
                <circle
                  cx="420"
                  cy="209"
                  r={(v + 4) * 23}
                  fill="none"
                  stroke={v ? "#ddd" : ink}
                />
                <text x="433" y={209 - (v + 4) * 23}>
                  {v}
                </text>
              </g>
            ))}
            {fields.map((k, j) => (
              <text key={k} x={polar(j, 4)[0]} y={polar(j, 4)[1]}>
                {ab[k]}
              </text>
            ))}
            {groups.map((c) => (
              <polygon
                key={c}
                points={stats
                  .map(({ scores }, j) => polar(j, scores[c - 1]))
                  .join(" ")}
                stroke={color(m, c)}
                fill={color(m, c)}
                fillOpacity=".1"
                strokeWidth="3"
              >
                <title>C{c}</title>
              </polygon>
            ))}
          </>
        )}
        {mode === 3 && (
          <>
            {ticks(-4, 4, 8).map((v) => (
              <g key={v}>
                <text x="23" y={195 - 36 * v}>
                  {v}
                </text>
                <path
                  d={"M60 " + (190 - 36 * v) + "H780"}
                  stroke={v ? "#ddd" : ink}
                />
              </g>
            ))}
            {fields.map((k, i) => (
              <text key={k} x={60 + i * 90} y="376">
                {ab[k]}
              </text>
            ))}
            {[...data.rows.filter((r) => r !== selected), selected].map((r) => (
              <polyline
                className="datum"
                key={r.Provinsi}
                points={points(r)}
                stroke={paint(r, m)}
                strokeWidth={r === selected ? 5 : 2}
                opacity={r === selected ? 1 : 0.48}
                fill="none"
                onClick={() => open(r)}
              >
                <title>{title(r.Provinsi)}</title>
              </polyline>
            ))}
          </>
        )}
      </Chart>
    </>
  );
}
function Agreement({ data }) {
  const [i, set] = useState(0),
    [a, b] = [
      [0, 2],
      [0, 1],
      [1, 2],
    ][i];
  const changed = data.rows.filter((r) => paint(r, a) !== paint(r, b));
  return (
    <>
      <Tabs
        items={["K-Means × Ward", "K-Means × K-Medoids", "K-Medoids × Ward"]}
        current={i}
        pick={set}
      />
      <p>
        Setelah menyamakan label berdasarkan anggota,{" "}
        <b>{38 - changed.length} dari 38 provinsi</b> (
        {fmt(((38 - changed.length) / 38) * 100, 1)}%) berada di kelompok yang
        sama.{" "}
        {changed.length > 0 &&
          "Yang berpindah kelompok adalah " + join(changed) + "."}
      </p>
      <GridTable
        headers={[
          methods[a] + " ↓",
          ...groups.map((c) => methods[b] + " C" + c),
        ]}
        rows={groups.map((c) => [
          "C" + c,
          ...groups.map((g) => {
            const rows = members(data, a, c).filter((r) => r[keys[b]] === g);
            return (
              <span
                className="matrix-count"
                style={{
                  background: rows.length ? color(b, g) : "transparent",
                }}
                title={join(rows)}
              >
                {rows.length}
              </span>
            );
          }),
        ])}
      />
    </>
  );
}
function Flow({ data }) {
  const columns = keys.map((key, j) => {
    let y = 44;
    return (j ? [1, 3, 4, 2] : groups).map((c) => {
      const rows = members(data, j, c),
        node = { rows, y, c, h: rows.length * 7 };
      y += node.h + 15;
      return node;
    });
  });
  return (
    <>
      <p>
        Lebar pita menunjukkan jumlah provinsi. Warna mengikuti kelompok
        K-Means. Arahkan kursor ke pita untuk melihat anggotanya.
      </p>
      <Chart h={380} label="Aliran keanggotaan">
        {columns.slice(0, 2).map((col, i) => {
          const ends = columns[i + 1].map((n) => n.y);
          return col.map((n) => {
            let start = n.y;
            return columns[i + 1].map((target, j) => {
              const part = n.rows.filter((r) => target.rows.includes(r));
              if (!part.length) return null;
              const h = part.length * 7,
                y = start + h / 2,
                end = ends[j] + h / 2;
              start += h;
              ends[j] += h;
              return (
                <path
                  key={j}
                  d={
                    "M" +
                    (120 + i * 300) +
                    " " +
                    y +
                    "c150 0 150 " +
                    (end - y) +
                    " 300 " +
                    (end - y)
                  }
                  fill="none"
                  stroke={paint(part[0], 0)}
                  strokeWidth={h}
                  opacity=".67"
                >
                  <title>{join(part)}</title>
                </path>
              );
            });
          });
        })}
        {columns.map((col, i) => (
          <g key={i} transform={"translate(" + (120 + i * 300) + " 0)"}>
            <text y="23">{methods[i]}</text>
            {col.map((n) => (
              <g key={n.c}>
                <rect
                  x="-8"
                  y={n.y}
                  width="16"
                  height={n.h}
                  stroke={ink}
                  fill={color(i, n.c)}
                />
                <text
                  className="halo"
                  x={i === 0 ? -48 : 48}
                  y={n.y + n.h / 2 + 5}
                >
                  C{n.c} ({n.rows.length})
                </text>
              </g>
            ))}
          </g>
        ))}
      </Chart>
    </>
  );
}
export function AnalysisCharts(props) {
  const { data, m } = props;
  return (
    <>
      <Gallery
        heading="Komponen utama"
        views={{
          Kontribusi: <Contributions data={data} />,
          "Scree plot": <Scree data={data} />,
          "Lingkaran korelasi": <Vectors {...props} circle />,
          ["Biplot · " + methods[m]]: <Vectors {...props} />,
        }}
      />
      <Gallery
        heading="Perbandingan metode"
        views={{
          "Evaluasi k": <Metrics data={data} />,
          Kesesuaian: <Agreement data={data} />,
          Aliran: <Flow data={data} />,
          ["Silhouette · " + methods[m]]: <Silhouette {...props} />,
          "Dendrogram Ward": <Tree {...props} />,
        }}
      />
      <Gallery
        heading="Profil klaster"
        m={m}
        views={Object.fromEntries(
          ["Heatmap", "Jarak antarklaster", "Radar", "Koordinat paralel"].map(
            (name, i) => [name, <Profiles {...props} mode={i} />],
          ),
        )}
      />
      <details>
        <summary>Karakteristik dan arah kebijakan · {methods[m]}</summary>
        <p>
          Rerata proporsi pekerja informal antarprovinsi mencapai 59,46%. Setiap
          provinsi berbobot sama. Pilihan kebijakan berikut perlu disesuaikan
          dengan kondisi setempat.
        </p>
        {groups.map((c) => {
          const rows = members(data, m, c),
            j = palette.indexOf(color(m, c));
          return (
            <div
              key={c}
              className="policy"
              style={{ borderColor: color(m, c) }}
            >
              <b>
                C{c} ·{" "}
                {
                  [
                    "Masa sekolah lebih panjang",
                    "Kemiskinan tinggi dan kesenjangan gender",
                    "Kemiskinan dan informalitas tertinggi",
                    "Pemberdayaan gender tertinggi",
                  ][j]
                }{" "}
                · {rows.length} provinsi
              </b>
              <p>
                Rerata kemiskinan {value(mean(rows, "p0_sep24"), "p0_sep24")},
                lama sekolah {fmt(mean(rows, "rls_24"))} tahun, pekerja informal{" "}
                {fmt(mean(rows, "informal_24"))}% dan IDG{" "}
                {fmt(mean(rows, "idg_24"))}.{" "}
                {
                  [
                    "Hubungkan pelatihan keterampilan dengan kebutuhan pemberi kerja.",
                    "Perluas akses perempuan ke pendidikan dan pembiayaan usaha.",
                    "Prioritaskan keberlanjutan sekolah dan perlindungan sosial pekerja informal.",
                    "Permudah pendaftaran usaha dan akses jaminan sosial bagi pekerja mandiri.",
                  ][j]
                }
              </p>
              {join(rows)}
            </div>
          );
        })}
      </details>
    </>
  );
}

function Atlas({ data, shapes, open, m, bubbles }) {
  const [k, set] = useState("p0_sep24");
  const shade = (r, f) =>
    scale(stat(data, f).Minimum, stat(data, f).Maksimum, 0, 1)(r[f]);
  return (
    <>
      <Field label={bubbles ? "Ukuran titik" : "Warna peta"} k={k} set={set} />
      <p>
        {bubbles
          ? "Titik yang lebih besar menunjukkan nilai lebih tinggi. Posisi mengikuti pusat geometris wilayah."
          : "Warna yang lebih gelap menunjukkan nilai lebih tinggi. Pilih peta mini untuk mengganti indikator."}{" "}
        Rentang {value(stat(data, k).Minimum, k)} hingga{" "}
        {value(stat(data, k).Maksimum, k)}. Pilih provinsi untuk melihat
        profilnya.
      </p>
      <svg
        className="atlas-map"
        viewBox="0 0 900 375"
        aria-label={indicators[k][0]}
      >
        {shapes.map(({ d, row }) => (
          <path
            className="datum"
            key={row.Provinsi}
            d={d}
            stroke="white"
            fill={bubbles ? "#deded8" : "#49358a"}
            fillOpacity={bubbles ? 1 : 0.16 + 0.84 * shade(row, k)}
            onClick={() => open(row)}
          >
            <title>
              {title(row.Provinsi)} · {value(row[k], k)}
            </title>
          </path>
        ))}
        {bubbles &&
          [...shapes]
            .sort((a, b) => b.row[k] - a.row[k])
            .map(({ row, center }) => (
              <circle
                className="datum"
                key={row.Provinsi}
                cx={center[0]}
                cy={center[1]}
                r={Math.sqrt(16 + 235 * shade(row, k))}
                stroke={ink}
                fill={paint(row, m)}
                fillOpacity=".85"
                onClick={() => open(row)}
              >
                <title>
                  {title(row.Provinsi)} · {value(row[k], k)}
                </title>
              </circle>
            ))}
      </svg>
      {!bubbles && (
        <div className="mini-maps">
          {fields.map((f) => (
            <button key={f} onClick={() => set(f)} aria-pressed={k === f}>
              {ab[f]} · {indicators[f][0]}
              <svg viewBox="0 0 900 375">
                {shapes.map(({ d, row }) => (
                  <path
                    key={row.Provinsi}
                    d={d}
                    stroke="white"
                    fill="#49358a"
                    fillOpacity={0.16 + 0.84 * shade(row, f)}
                  />
                ))}
              </svg>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
function Regions({ data, m, open }) {
  const starts = [
    "ACEH",
    "DKI JAKARTA",
    "BALI",
    "KALIMANTAN BARAT",
    "SULAWESI UTARA",
    "MALUKU",
  ].map((name) => data.rows.findIndex((r) => r.Provinsi === name));
  return (
    <>
      <p>
        Panjang setiap bagian menunjukkan proporsi provinsi dalam klaster. Buka
        nama wilayah untuk memilih provinsi dan melihat persentase penduduk
        miskin.
      </p>
      {[
        "Sumatera",
        "Jawa",
        "Bali & Nusa Tenggara",
        "Kalimantan",
        "Sulawesi",
        "Maluku & Papua",
      ].map((name, i) => {
        const rows = data.rows.slice(starts[i], starts[i + 1]);
        return (
          <details key={name} className="islands">
            <summary>
              {name} ({rows.length})
              <span>
                {groups.map((c) => {
                  const part = rows.filter((r) => r[keys[m]] === c);
                  return (
                    part.length > 0 && (
                      <b
                        key={c}
                        title={join(part)}
                        style={{ flex: part.length, background: color(m, c) }}
                      >
                        {part.length}
                      </b>
                    )
                  );
                })}
              </span>
            </summary>
            <div className="chart-tabs">
              {rows.map((r) => (
                <button
                  key={r.Provinsi}
                  onClick={() => open(r)}
                  style={{ background: paint(r, m) }}
                >
                  {title(r.Provinsi)} · C{r[keys[m]]} ·{" "}
                  {value(r.p0_sep24, "p0_sep24")}
                </button>
              ))}
            </div>
          </details>
        );
      })}
    </>
  );
}
export function Geography(props) {
  return (
    <Gallery
      heading="Pola wilayah"
      m={props.m}
      views={{
        "Gugus kepulauan": <Regions {...props} />,
        "Atlas indikator": <Atlas {...props} />,
        "Peta titik": <Atlas {...props} bubbles />,
      }}
    />
  );
}
export function FullTable({ data, m, open }) {
  const [[k, dir], sort] = useState(["p0_sep24", -1]);
  const labels = { Provinsi: "Provinsi", [keys[m]]: "Klaster", ...ab };
  const field = k in labels ? k : keys[m];
  const rows = [...data.rows].sort(
    (a, b) =>
      dir *
      (field === "Provinsi"
        ? a[field].localeCompare(b[field])
        : a[field] - b[field]),
  );
  return (
    <details>
      <summary>Data lengkap 38 provinsi · {methods[m]}</summary>
      <p>
        Pilih judul kolom untuk mengurutkan data dan nama provinsi untuk membuka
        profil.
      </p>
      <div className="scroll province-list">
        <table>
          <thead>
            <tr>
              {Object.entries(labels).map(([f, name]) => (
                <th key={f}>
                  <button onClick={() => sort([f, f === field ? -dir : 1])}>
                    {name}
                    {field === f ? (dir === 1 ? " ↑" : " ↓") : ""}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.Provinsi}>
                <td>
                  <button onClick={() => open(r)}>{title(r.Provinsi)}</button>
                </td>
                <td>
                  <b style={{ background: paint(r, m) }}>C{r[keys[m]]}</b>
                </td>
                {fields.map((f) => (
                  <td key={f}>{value(r[f], f)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
