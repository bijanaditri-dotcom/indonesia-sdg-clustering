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
  abbreviations,
  Picker,
  GridTable,
} from "./shared";
import {
  AnalysisCharts,
  ClusterBounds,
  ExploreCharts,
  Geography,
  FullTable,
  z,
} from "./charts";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { geoPath, geoIdentity } from "d3-geo";
import { select } from "d3-selection";
import { zoom, zoomIdentity } from "d3-zoom";
import {
  Download,
  Map,
  ChartScatter,
  Plus,
  Minus,
  Maximize,
  X,
  Lightbulb,
  Menu,
  ChartPie,
  ArrowUpRight,
  ArrowDown,
  ArrowRight,
  FileText,
} from "lucide-react";
import "@fontsource-variable/darker-grotesque";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/jetbrains-mono/latin-500.css";
import "./style.css";
import "./charts.css";

const sections = ["Ringkasan", "Eksplorasi", "Analisis", "Metodologi"];
const anchor = (name) => name.toLowerCase();
const root = createRoot(document.getElementById("root"));
async function load() {
  const [data, geo] = await Promise.all(
    ["results.json", "indonesia.geojson"].map(async (file) => {
      const response = await fetch(import.meta.env.BASE_URL + file);
      if (!response.ok) throw Error(file);
      return response.json();
    }),
  );
  const projection = geoIdentity()
    .reflectY(true)
    .fitExtent(
      [
        [28, 16],
        [872, 351],
      ],
      geo,
    );
  const path = geoPath(projection);
  const shapes = geo.features.map((feature) => {
    const name = feature.properties.PROVINSI.toUpperCase().replace(
      "DAERAH ISTIMEWA",
      "DI",
    );
    const row = data.rows.find((r) => r.Provinsi === name);
    if (!row) throw Error(name);
    return { row, d: path(feature), center: path.centroid(feature) };
  });
  if (new Set(shapes.map((s) => s.row)).size !== 38 || shapes.length !== 38)
    throw Error("Peta");
  root.render(<Site data={data} shapes={shapes} />);
}

function Site({ data, shapes }) {
  const [route, setRoute] = useState(location.hash);
  const dashboard =
    route === "#statistik" ||
    sections.some((name) => route === "#" + anchor(name));
  useEffect(() => {
    const navigate = () => setRoute(location.hash);
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  useEffect(() => {
    document.title = dashboard
      ? "NusaCluster | Dashboard 2024"
      : "NusaCluster | Profil 38 provinsi Indonesia 2024";
    const target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView({ behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [dashboard]);
  return dashboard ? (
    <App data={data} shapes={shapes} />
  ) : (
    <About data={data} />
  );
}

function Brand() {
  return (
    <a className="brand" href="#about" aria-label="NusaCluster, beranda">
      <span className="logo">
        <i />
        <i />
        <i />
        <i />
      </span>
      NusaCluster
    </a>
  );
}
load().catch(() =>
  root.render(
    <main>
      Data gagal dimuat.{" "}
      <button onClick={() => location.reload()}>Muat ulang</button>
    </main>,
  ),
);

function Boxplot({ data, field, selected, onSelect }) {
  const values = data.rows.map((row) => row[field]).sort((a, b) => a - b);
  // Interpolasi kuantil mengikuti quantile(type = 7) di R.
  function quantile(p) {
    const index = (values.length - 1) * p;
    const lower = Math.floor(index);
    return (
      values[lower] + (index - lower) * (values[lower + 1] - values[lower])
    );
  }
  const [q1, median, q3] = [0.25, 0.5, 0.75].map(quantile);
  const margin = 1.5 * (q3 - q1);
  const inside = values.filter((x) => x >= q1 - margin && x <= q3 + margin);
  const outliers = data.outliers.filter((o) => o.Variabel === field);
  const position = (x) =>
    ((x - values[0]) / (values.at(-1) - values[0])) * 94 + 3;
  const segment = (a, b) => ({
    left: position(a) + "%",
    width: position(b) - position(a) + "%",
  });
  return (
    <button className="boxplot" aria-pressed={selected} onClick={onSelect}>
      <strong>{indicators[field][0]}</strong>
      <span className="distribution" aria-hidden="true">
        <i className="whisker" style={segment(inside[0], inside.at(-1))} />
        <i className="quartiles" style={segment(q1, q3)} />
        <i className="median" style={{ left: position(median) + "%" }} />
        {outliers.map((o) => (
          <i
            key={o.Provinsi}
            className="outlier"
            style={{ left: position(o.Nilai) + "%" }}
            title={title(o.Provinsi) + " · " + value(o.Nilai, field)}
          />
        ))}
      </span>
      <span className="limits">
        <span>{value(values[0], field)}</span>
        <span>{value(values.at(-1), field)}</span>
      </span>
      <span>
        Median <b>{value(median, field)}</b> · {outliers.length} pencilan
      </span>
    </button>
  );
}

function DescriptiveStats({ data }) {
  const rows = data.descriptive.map((stat) => {
    const key = stat.Variabel;
    const [label, unit] = indicators[key];
    const position =
      (100 * (stat.Median - stat.Minimum)) / (stat.Maksimum - stat.Minimum);
    return [
      <span className="indicator-name">
        <b>{abbreviations[key]}</b> {label}
      </span>,
      value(stat.Mean, key),
      value(stat.Median, key),
      unit === "Rp" ? value(stat.SD, key) : fmt(stat.SD, 3),
      value(stat.Minimum, key),
      value(stat.Maksimum, key),
      fmt((100 * stat.SD) / stat.Mean, 1) + "%",
      (stat.Skewness > 0 ? "+" : "") + fmt(stat.Skewness, 3),
      <span className="median-track" aria-hidden="true">
        <i style={{ left: position + "%" }} />
      </span>,
    ];
  });
  return (
    <article id="statistik" className="panel paper descriptive">
      <h3>
        Statistik deskriptif {rows.length} indikator (N = {data.rows.length})
      </h3>
      <p>
        Setiap provinsi berbobot sama. SD menunjukkan simpangan baku sampel dan
        CV menunjukkan simpangan baku relatif terhadap rata-rata. Garis hitam
        menandai posisi median antara nilai minimum dan maksimum.
      </p>
      <GridTable
        headers={[
          "Indikator",
          "Mean",
          "Median",
          "SD",
          "Min",
          "Maks",
          "CV",
          "Skewness",
          "Rentang & median",
        ]}
        rows={rows}
      />
      <p>
        Persentase penduduk miskin memiliki variasi relatif terbesar (CV 59,7%).
        Skewness positif menunjukkan ekor distribusi yang lebih panjang ke arah
        nilai tinggi, sedangkan nilai negatif menunjukkan arah sebaliknya.
      </p>
    </article>
  );
}

function Exploration({ data, open }) {
  const fields = data.descriptive.map((d) => d.Variabel);
  const [field, setField] = useState("p0_sep24");
  const [pair, setPair] = useState([0, 8]);
  const [x, y] = pair;
  const r = data.correlation[x][y];
  const selectedOutliers = data.outliers.filter((o) => o.Variabel === field);
  const name = (i) => indicators[fields[i]][0];
  return (
    <div className="diagnostics">
      <article className="panel paper">
        <h3>Sebaran sembilan indikator</h3>
        <p>
          Setiap boxplot memakai skala sendiri. Kotak menunjukkan 50% nilai
          tengah, garis hitam menunjukkan median, dan titik merah menandai 16
          pencilan dari 38 provinsi. Pilih indikator untuk melihat rinciannya.
        </p>
        <div className="boxes">
          {fields.map((key) => (
            <Boxplot
              key={key}
              data={data}
              field={key}
              selected={field === key}
              onSelect={() => setField(key)}
            />
          ))}
        </div>
        <div className="outlier-info" aria-live="polite">
          <b>
            {indicators[field][0]} · {abbreviations[field]}
          </b>
          {selectedOutliers.length === 0
            ? "Seluruh nilai berada dalam batas 1,5 × IQR."
            : selectedOutliers.map((o) => (
                <button
                  key={o.Provinsi}
                  onClick={() =>
                    open(data.rows.find((row) => row.Provinsi === o.Provinsi))
                  }
                >
                  {title(o.Provinsi)} · {value(o.Nilai, field)}{" "}
                  <ArrowUpRight size={14} />
                </button>
              ))}
        </div>
      </article>
      <div className="pair">
        <article className="panel paper">
          <h3>Kelayakan PCA</h3>
          <p>
            Nilai KMO keseluruhan <b>{fmt(data.kmo, 3)}</b>. Grafik menunjukkan
            kecukupan tiap indikator (MSA) pada skala 0–1. Garis putus-putus
            menunjukkan ambang 0,50.
          </p>
          {fields.map((key, i) => (
            <div className="msa" key={key}>
              <span>{abbreviations[key]}</span>
              <span className="msa-track">
                <i style={{ width: data.msa[i] * 100 + "%" }} />
              </span>
              <b>{fmt(data.msa[i], 3)}</b>
            </div>
          ))}
          <p>
            Semua indikator melewati ambang. Garis kemiskinan (GK) paling dekat
            dengan batas, dengan MSA {fmt(data.msa[1], 3)}.
          </p>
        </article>
        <article className="panel paper">
          <h3>Korelasi Pearson</h3>
          <p>Pilih sel untuk membaca hubungan dua indikator di 38 provinsi.</p>
          <div className="matrix-scroll" tabIndex={0}>
            <div className="matrix">
              <span />
              {fields.map((k) => (
                <b key={k}>{abbreviations[k]}</b>
              ))}
              {data.correlation.map((row, i) => (
                <React.Fragment key={i}>
                  <b>{abbreviations[fields[i]]}</b>
                  {row.map((v, j) => (
                    <button
                      key={j}
                      aria-label={name(i) + " dan " + name(j) + " " + fmt(v, 3)}
                      aria-pressed={x === i && y === j}
                      onClick={() => setPair([i, j])}
                      style={{
                        backgroundColor:
                          v < 0
                            ? "rgba(255,121,94," + Math.abs(v) + ")"
                            : "rgba(96,203,177," + v + ")",
                      }}
                    >
                      {fmt(v, 2)}
                    </button>
                  ))}
                </React.Fragment>
              ))}
            </div>
          </div>
          <div className="scale">
            <span>−1 · Negatif</span>
            <span>0</span>
            <span>+1 · Positif</span>
          </div>
          <p aria-live="polite">
            <b>
              {name(x)} · {name(y)} (r = {fmt(r, 3)})
            </b>
            <br />
            {x === y
              ? "Setiap indikator berkorelasi sempurna dengan dirinya sendiri."
              : Math.abs(r) < 0.1
                ? "Hubungan linear kedua indikator sangat lemah."
                : r > 0
                  ? "Provinsi dengan nilai lebih tinggi pada indikator pertama cenderung memiliki nilai lebih tinggi pada indikator kedua."
                  : "Provinsi dengan nilai lebih tinggi pada indikator pertama cenderung memiliki nilai lebih rendah pada indikator kedua."}
          </p>
        </article>
      </div>
    </div>
  );
}

function About({ data }) {
  const model = data.metrics.find(
    (row) => row.Metode === "PCA + K-Means" && row.k === 4,
  );
  const stats = [
    ["Provinsi", data.rows.length],
    ["Indikator BPS", data.descriptive.length],
    ["Varians 2 PC", fmt(data.eigen[1]["cumulative.variance.percent"]) + "%"],
    ["Klaster terpilih", "k = " + model.k],
    ["Silhouette", fmt(model.Silhouette, 4)],
    ["Hopkins", fmt(data.hopkins, 7)],
  ];
  const members = [
    ["Afqi Shari'Ati Zia", "140610240063"],
    ["Farah Amalia Diena", "140610240075"],
    ["Syahid Fattahul Ihsan", "140610240076"],
    ["Nazmi Nurul Afiyah", "140610240078"],
    ["Gania Zarakova Vijkonavo", "140610240083"],
    ["Algafuri Decembra Nawa", "140610240087"],
    ["Bijan Ramadhan Aditri", "140610240093"],
  ];
  return (
    <>
      <header>
        <div className="wrap nav">
          <Brand />
          <a className="team-link" href="#tim">
            Tim peneliti <ArrowDown size={17} />
          </a>
        </div>
      </header>
      <main id="about" className="cover">
        <div className="cover-intro">
          <div aria-hidden="true" className="motif motif-left">
            <i />
            <i />
            <i />
            <i />
          </div>
          <div aria-hidden="true" className="motif motif-right">
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="wrap">
            <h1>
              Klastering Profil Ketenagakerjaan dan Pembangunan Inklusif 38
              Provinsi di Indonesia Tahun 2024 Menggunakan Pendekatan{" "}
              <mark>PCA-Based Clustering</mark>
            </h1>
            <p>
              Eksplorasi multivariat atas ketimpangan kemiskinan, modal manusia,
              dinamika pasar tenaga kerja formal-informal, dan pemberdayaan
              gender di seluruh 38 provinsi Indonesia menggunakan reduksi
              dimensi Principal Component Analysis dan perbandingan algoritma
              K-Means, K-Medoids (PAM), serta Hierarchical Ward.
            </p>
            <div className="cover-actions">
              <a href="#ringkasan">
                Open Dashboard <ArrowRight size={20} />
              </a>
              <a
                className="report-link"
                href="https://docs.google.com/document/d/183eFH313s5Mx8-69bA27m2qRzdPwdXXB6lHKmtYAbYM/edit?tab=t.0"
                target="_blank"
                rel="noopener noreferrer"
              >
                <FileText size={18} /> Open Report
              </a>
            </div>
          </div>
        </div>
        <div className="wrap">
          <dl className="stats">
            {stats.map(([name, number]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{number}</dd>
              </div>
            ))}
          </dl>
          <p className="model-note">
            Skor Silhouette menggunakan PCA + K-Means dengan empat klaster.
            Nilai Hopkins mengikuti angka acuan tim peneliti.
          </p>
          <section id="tim">
            <h2>Tim peneliti</h2>
            <div className="panel team">
              <div>
                <h3>Kelompok 1 · Data Mining Kelas C</h3>
                <p>
                  Fokus penelitian mencakup pekerjaan layak (SDG 8), kemiskinan
                  (SDG 1), pendidikan (SDG 4), dan kesetaraan gender (SDG 5).
                </p>
                <b>Dosen pengampu</b>
                <p>Sinta Septi Pangastuti, S.Si., M.Stat.</p>
              </div>
              <div>
                <h3>Anggota kelompok dan NPM</h3>
                <ul>
                  {members.map(([name, npm]) => (
                    <li key={npm}>
                      <span>{name}</span>
                      <span className="npm">{npm}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}

function MapPanel({ data, shapes, m, filter, open }) {
  const [scatter, setScatter] = useState(false);
  const [tip, setTip] = useState(null);
  const canvas = useRef(null);
  const controller = useRef(null);
  useEffect(() => {
    if (scatter) return;
    const svg = select(canvas.current);
    const behavior = zoom()
      .scaleExtent([1, 10])
      .translateExtent([
        [0, 0],
        [900, 375],
      ])
      .on("zoom", (event) => {
        svg.select("g").attr("transform", event.transform);
        setTip(null);
      });
    svg.call(behavior).on("wheel.zoom", null).on("dblclick.zoom", null);
    controller.current = (factor) =>
      factor
        ? svg.call(behavior.scaleBy, factor)
        : svg.call(behavior.transform, zoomIdentity);
    return () => svg.on(".zoom", null);
  }, [scatter]);
  const mark = (r) => {
    const c = r[keys[m]];
    return {
      fill: color(m, c),
      opacity: !filter || filter === c ? 1 : 0.18,
      onClick: () => open(r),
      onPointerMove: (e) => {
        const bounds = e.currentTarget
          .closest(".canvas")
          .getBoundingClientRect();
        setTip({
          x: Math.max(92, Math.min(bounds.width - 92, e.clientX - bounds.left)),
          y: Math.max(64, e.clientY - bounds.top),
          r,
        });
      },
      onPointerLeave: () => setTip(null),
    };
  };
  return (
    <article className="panel geography">
      <div className="bar">
        <h2>{scatter ? "Sebaran skor PCA" : "Peta persebaran"}</h2>
        <div className="switch">
          {[Map, ChartScatter].map((Icon, i) => (
            <button
              key={i}
              aria-pressed={scatter === !!i}
              onClick={() => {
                setScatter(!!i);
                setTip(null);
              }}
            >
              <Icon size={17} />
              {i ? "PCA" : "Peta"}
            </button>
          ))}
        </div>
      </div>
      <div className={"canvas " + (scatter ? "plot" : "")}>
        {scatter ? (
          <svg viewBox="0 0 900 375" aria-label="Skor PC1 dan PC2 per provinsi">
            {[-10, -8, -6, -4, -2, 0, 2, 4].map((x) => (
              <g key={x}>
                <path
                  d={`M${570 + x * 49} 28v297`}
                  stroke={x ? "#ddd" : "#777"}
                />
                <text x={570 + x * 49} y="344">
                  {x}
                </text>
              </g>
            ))}
            {[-4, -2, 0, 2, 4].map((y) => (
              <g key={y}>
                <path
                  d={`M55 ${176 - y * 34}h780`}
                  stroke={y ? "#ddd" : "#777"}
                />
                <text x="32" y={181 - y * 34}>
                  {y}
                </text>
              </g>
            ))}
            <text x="450" y="366">
              PC1 (49,80%)
            </text>
            <text x="110" y="19">
              PC2 (20,58%)
            </text>
            <ClusterBounds {...{ data, m, filter }} />
            {data.rows.map((r) => (
              <circle
                key={r.Provinsi}
                cx={570 + r.PC1 * 49}
                cy={176 - r.PC2 * 34}
                r="7"
                {...mark(r)}
              />
            ))}
          </svg>
        ) : (
          <>
            <svg
              ref={canvas}
              viewBox="0 0 900 375"
              aria-label="Peta klaster 38 provinsi Indonesia"
            >
              <g>
                {shapes.map(({ row, d }) => (
                  <path key={row.Provinsi} d={d} {...mark(row)} />
                ))}
              </g>
            </svg>
            <div className="zoom">
              {[
                [Plus, "Perbesar", 1.6],
                [Minus, "Perkecil", 0.625],
                [Maximize, "Atur ulang peta", 0],
              ].map(([Icon, label, factor]) => (
                <button
                  key={label}
                  aria-label={label}
                  title={label}
                  onClick={() => controller.current(factor)}
                >
                  <Icon size={17} />
                </button>
              ))}
            </div>
            <div className="north" aria-hidden="true">
              N
              <svg viewBox="0 0 24 28">
                <path
                  stroke="currentColor"
                  fill="white"
                  d="M12 1L2 26l10-6 10 6Z"
                />
                <path fill="currentColor" d="M12 1L2 26l10-6Z" />
              </svg>
            </div>
          </>
        )}
        {tip && (
          <div className="tooltip" style={{ left: tip.x, top: tip.y }}>
            {title(tip.r.Provinsi)}
            <br />
            Klaster {tip.r[keys[m]]}
            {scatter && (
              <>
                <br />
                {fmt(tip.r.PC1)} · {fmt(tip.r.PC2)}
              </>
            )}
          </div>
        )}
      </div>
      <div className="mapfoot">
        <Picker
          label="Pilih provinsi"
          value=""
          onChange={(e) => open(data.rows[+e.target.value])}
        >
          <option value="" disabled>
            Pilih provinsi
          </option>
          {data.rows.map((r, i) => (
            <option key={i} value={i}>
              {title(r.Provinsi)}
            </option>
          ))}
        </Picker>
        <span>
          {scatter
            ? "Tanda × menunjukkan pusat klaster"
            : "Klik provinsi untuk melihat profil"}
        </span>
      </div>
    </article>
  );
}

function Composition({ rows, m, filter, choose }) {
  const sets = groups.map((c) => rows.filter((r) => r[keys[m]] === c));
  let offset = 0;
  return (
    <article className="panel composition">
      <div className="bar">
        <h2>Komposisi klaster</h2>
        <ChartPie size={21} />
      </div>
      <div className="ring">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          {sets.map((set, i) => {
            const a = offset;
            offset += (set.length / 38) * 2 * Math.PI;
            const point = (r, t) =>
              [100 + r * Math.sin(t), 100 - r * Math.cos(t)].join(" ");
            const d = `M${point(94, a)}A94 94 0 0 1 ${point(94, offset)}L${point(61, offset)}A61 61 0 0 0 ${point(61, a)}Z`;
            return (
              <path
                key={i}
                d={d}
                fill={color(m, i + 1)}
                onClick={() => choose(i + 1)}
                opacity={!filter || filter === i + 1 ? 1 : 0.25}
              />
            );
          })}
        </svg>
        <div>
          <strong>{filter ? sets[filter - 1].length : 38}</strong>Provinsi
        </div>
      </div>
      <div className="legend">
        {sets.map((set, i) => (
          <button
            key={i}
            aria-pressed={filter === i + 1}
            onClick={() => choose(i + 1)}
          >
            <i style={{ background: color(m, i + 1) }} />
            Klaster {i + 1}
            <b>{set.length}</b>
            <small>{fmt((set.length / 38) * 100, 1)}%</small>
          </button>
        ))}
      </div>
    </article>
  );
}
function Analysis({ data, m, indicator, open }) {
  const method = "PCA + " + methods[m];
  const filtered = (list) => list.filter((d) => d.Metode === method);
  return (
    <section id="analisis">
      <h2>Hasil analisis</h2>
      <div className="pair">
        <article className="panel paper">
          <h3>Keragaman yang dijelaskan PCA</h3>
          <p>
            Dua komponen utama merangkum <b>70,38%</b> variasi sembilan
            indikator. PC1 paling kuat terkait rata-rata lama sekolah, sedangkan
            PC2 dengan garis kemiskinan. Hanya PC1 dan PC2 memiliki nilai eigen
            di atas 1 ({fmt(data.eigen[0].eigenvalue, 3)} dan{" "}
            {fmt(data.eigen[1].eigenvalue, 3)}).
          </p>
          {data.eigen.map((e, i) => (
            <div className="eigen" key={i}>
              PC{i + 1}
              <span>
                <i
                  style={{
                    width: e["variance.percent"] + "%",
                    background: i < 2 ? "#ff795e" : "#bbb",
                  }}
                />
              </span>
              <span title={"Nilai eigen " + fmt(e.eigenvalue, 3)}>
                {fmt(e["variance.percent"])}%
              </span>
            </div>
          ))}
        </article>
        <article className="panel paper">
          <h3>Evaluasi {methods[m]}</h3>
          <p>
            Silhouette dan CHI yang lebih tinggi serta DBI yang lebih rendah
            menunjukkan pemisahan lebih baik menurut masing-masing ukuran.
          </p>
          <GridTable
            headers={["k", "Silhouette", "DBI", "CHI", "Ukuran"]}
            rows={filtered(data.metrics).map((d) => [
              d.k === 4 ? <b>4 ✓</b> : d.k,
              fmt(d.Silhouette, 4),
              fmt(d.DBI, 4),
              fmt(d.CHI),
              d.Ukuran_Cluster,
            ])}
          />
          <p>
            Dua klaster memberi Silhouette tertinggi tetapi sangat timpang.
            Empat klaster dipilih untuk membedakan profil secara lebih rinci.
            Kestabilannya belum diuji.
          </p>
        </article>
      </div>
      <AnalysisCharts {...{ data, m, open }} />
      <details open>
        <summary>Rata-rata indikator per klaster · {methods[m]}</summary>
        <GridTable
          headers={["Indikator", ...groups.map((c) => "Klaster " + c)]}
          rows={Object.entries(indicators).map(([key, [label]]) => [
            label,
            ...groups.map((c) =>
              value(
                mean(
                  data.rows.filter((r) => r[keys[m]] === c),
                  key,
                ),
                key,
              ),
            ),
          ])}
        />
      </details>
      <details open>
        <summary>Koefisien PCA dan uji Kruskal–Wallis · {methods[m]}</summary>
        <p>
          Setelah koreksi Benjamini–Hochberg, delapan indikator memiliki nilai p
          di bawah 0,05. Hanya harapan lama sekolah yang berada di atas ambang
          itu. Uji ini bersifat eksploratif karena indikator yang sama membentuk
          klaster.
        </p>
        <GridTable
          headers={["Indikator", "PC1", "PC2", "Bobot dominan"]}
          rows={data.loadings.map((l) => [
            indicators[l.variable][0],
            fmt(l.PC1, 3),
            fmt(l.PC2, 3),
            Math.abs(l.PC1) > Math.abs(l.PC2) ? "PC1" : "PC2",
          ])}
        />

        <p>
          Median per klaster, nilai p Kruskal–Wallis dan pasangan Dunn dengan p
          terkoreksi di bawah 0,05. Koreksi Benjamini–Hochberg (BH) diterapkan
          pada uji global dan secara terpisah pada pasangan tiap indikator.
        </p>
        <GridTable
          headers={[
            "Indikator",
            ...groups.map((c) => "Median C" + c),
            "p",
            "p (BH)",
            "Keputusan",
            "Pasangan Dunn (BH)",
          ]}
          rows={filtered(data.tests).map((t) => [
            abbreviations[t.Variabel],
            ...groups.map((c) => value(t["Median_C" + c], t.Variabel)),
            fmt(t.P_Value, 4),
            fmt(t.P_Adjusted, 4),
            t.Keputusan,
            filtered(data.dunn)
              .filter((d) => d.Variabel === t.Variabel && d["P.adj"] < 0.05)
              .map(
                (d) =>
                  "C" +
                  d.Comparison.replace(" - ", "–C") +
                  " (" +
                  fmt(d["P.adj"], 3) +
                  ")",
              )
              .join(", ") || "—",
          ])}
        />
      </details>
      <FullTable {...{ data, m, open }} />
      <details open>
        <summary>Uji lanjut Dunn · {indicators[indicator][0]}</summary>
        <p>
          Pasangan klaster dengan p terkoreksi di bawah 0,05 menunjukkan
          perbedaan peringkat pada indikator yang dipilih di Eksplorasi.
        </p>
        <GridTable
          headers={["Klaster", "Z", "p terkoreksi"]}
          rows={filtered(data.dunn)
            .filter((d) => d.Variabel === indicator)
            .map((d) => [d.Comparison, fmt(d.Z, 3), fmt(d["P.adj"], 5)])}
        />
      </details>
    </section>
  );
}

function App({ data, shapes }) {
  const [m, setMethod] = useState(0);
  const [filter, setFilter] = useState(0);
  const [indicator, setIndicator] = useState("tpak_agt24");
  const [reverse, setReverse] = useState(false);
  const [selected, setSelected] = useState(null);
  const [active, setActive] = useState("Ringkasan");
  const [menu, setMenu] = useState(false);
  const dialog = useRef(null);
  const rows = data.rows
    .filter((r) => !filter || r[keys[m]] === filter)
    .sort((a, b) => (reverse ? 1 : -1) * (a[indicator] - b[indicator]));
  const choose = (c) => setFilter(c === filter ? 0 : c);
  function open(r) {
    setSelected(r);
    dialog.current.showModal();
  }
  useEffect(() => {
    const track = () => {
      if (
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 2
      ) {
        setActive(sections.at(-1));
        return;
      }
      setActive(
        sections
          .filter(
            (name) =>
              document.getElementById(anchor(name)).getBoundingClientRect()
                .top < 160,
          )
          .at(-1) || sections[0],
      );
    };
    track();
    window.addEventListener("scroll", track);
    const observer = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("visible");
          observer.unobserve(e.target);
        }
      }),
    );
    document.querySelectorAll("section").forEach((el) => observer.observe(el));
    return () => {
      window.removeEventListener("scroll", track);
      observer.disconnect();
    };
  }, []);
  function download() {
    const fields = Object.keys(data.rows[0]).filter((k) => k !== "_row");
    const csv = [
      fields.join(","),
      ...rows.map((r) => fields.map((k) => r[k]).join(",")),
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download =
      "nusacluster-2024" +
      (filter ? "-" + methods[m] + "-" + filter : "") +
      ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <>
      <header>
        <div className="wrap nav">
          <Brand />
          <nav className={menu ? "expanded" : ""}>
            {sections.map((name) => (
              <a
                key={name}
                aria-current={active === name ? "location" : undefined}
                href={"#" + anchor(name)}
                onClick={() => setMenu(false)}
              >
                {name}
              </a>
            ))}
          </nav>
          <button
            className="download"
            onClick={download}
            aria-label="Unduh data CSV"
          >
            <Download size={17} />
            <span>Unduh data</span>
          </button>
          <button
            className="menu"
            aria-label="Menu navigasi"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main className="wrap">
        <section id="ringkasan">
          <div className="intro">
            <div>
              <h1>
                Profil provinsi Indonesia <em>2024</em>
              </h1>
              <p>
                Pengelompokan 38 provinsi berdasarkan 9 indikator
                ketenagakerjaan dan pembangunan inklusif.
              </p>
            </div>
            <Picker
              label="Metode klastering"
              value={m}
              onChange={(e) => {
                setMethod(+e.target.value);
                setFilter(0);
              }}
            >
              {methods.map((name, i) => (
                <option key={name} value={i}>
                  PCA + {name}
                </option>
              ))}
            </Picker>
          </div>
          <div className="overview">
            <MapPanel {...{ data, shapes, m, filter, open }} />
            <Composition rows={data.rows} {...{ m, filter, choose }} />
          </div>
          <aside aria-live="polite">
            <Lightbulb />
            <div>
              <b>{filter ? "Klaster " + filter : "Temuan utama"}</b>
              {filter ? (
                <>
                  {join(rows)}.{" "}
                  <button onClick={() => setFilter(0)}>Tampilkan semua</button>
                </>
              ) : (
                <>
                  K-Means dan K-Medoids menghasilkan kelompok provinsi yang
                  sama. Pada metode Ward, hanya{" "}
                  <strong>Kalimantan Barat</strong> dan{" "}
                  <strong>Kalimantan Selatan</strong> yang berpindah kelompok.
                </>
              )}
            </div>
          </aside>
          <Geography {...{ data, shapes, m, open }} />
        </section>
        <section id="eksplorasi">
          <h2>Eksplorasi indikator</h2>
          <Exploration data={data} open={open} />
          <DescriptiveStats data={data} />
          <h3>Distribusi dan peringkat provinsi</h3>
          <p className="context">
            Papua Tengah dan Papua Pegunungan memiliki rata-rata partisipasi
            kerja 80,67%. Di kedua provinsi ini, rata-rata proporsi pekerjaan
            informal mencapai 91,39% dan persentase penduduk miskin mencapai
            28,63%. Tingginya partisipasi kerja perlu dibaca bersama kondisi
            pekerjaan.
          </p>
          <div className="tools">
            <Picker
              label="Indikator"
              value={indicator}
              onChange={(e) => setIndicator(e.target.value)}
            >
              {Object.entries(indicators).map(([key, [label]]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </Picker>
          </div>
          <ExploreCharts {...{ data, m, open, indicator }} />
          <article className="panel paper">
            <h3>
              Peringkat provinsi · {indicators[indicator][0]}{" "}
              {indicators[indicator][3]} 2024
            </h3>
            <div className="tools">
              <Picker
                label={"Klaster · " + methods[m]}
                value={filter}
                onChange={(e) => setFilter(+e.target.value)}
              >
                <option value="0">Semua klaster</option>
                {groups.map((c) => (
                  <option key={c} value={c}>
                    Klaster {c}
                  </option>
                ))}
              </Picker>
              <Picker
                label="Urutkan peringkat"
                value={reverse ? "asc" : "desc"}
                onChange={(e) => setReverse(e.target.value === "asc")}
              >
                <option value="desc">Tertinggi ke terendah</option>
                <option value="asc">Terendah ke tertinggi</option>
              </Picker>
            </div>
            <p>
              Rata-rata sederhana {rows.length} provinsi sebesar{" "}
              <b>{value(mean(rows, indicator), indicator)}</b>. Nilai terendah
              di {title(rows.at(reverse ? 0 : -1).Provinsi)} (
              {value(rows.at(reverse ? 0 : -1)[indicator], indicator)}) dan
              tertinggi di {title(rows.at(reverse ? -1 : 0).Provinsi)} (
              {value(rows.at(reverse ? -1 : 0)[indicator], indicator)}).
            </p>
            <div className="ranking" key={[indicator, m, filter, reverse].join("-")}>
              {rows.map((r) => (
                <button key={r.Provinsi} onClick={() => open(r)}>
                  <span>{title(r.Provinsi)}</span>
                  <span className="track">
                    <i
                      style={{
                        background: color(m, r[keys[m]]),
                        width:
                          (r[indicator] /
                            (indicator === "gk_sep24"
                              ? 1100000
                              : indicator.endsWith("ls_24")
                                ? 16
                                : 100)) *
                            100 +
                          "%",
                      }}
                    />
                  </span>
                  <b>{value(r[indicator], indicator)}</b>
                  <ArrowUpRight size={15} />
                </button>
              ))}
            </div>
          </article>
        </section>
        <Analysis {...{ data, m, indicator, open }} />
        <section id="metodologi">
          <h2>Metodologi</h2>
          <p>
            Penelitian ini mencari provinsi dengan profil serupa agar perbedaan
            akses pekerjaan, kesejahteraan, pendidikan, dan kesetaraan gender
            lebih mudah ditelaah. Nomor klaster adalah label, tanpa urutan
            kualitas.
          </p>
          <GridTable
            headers={["Indikator", "Satuan", "Periode", "Tujuan"]}
            rows={Object.values(indicators).map(([name, unit, sdg, month]) => [
              name,
              unit || "Indeks",
              (month || "") + " 2024",
              "SDG " + sdg,
            ])}
          />
          <p>
            Setiap provinsi memiliki bobot yang sama. Seluruh 342 nilai
            tersedia. Sebanyak 16 nilai di luar batas IQR tetap disertakan.
            Setiap indikator distandardisasi sebelum PCA. Dua komponen dengan
            eigenvalue di atas satu dipakai untuk menghitung jarak Euclidean.
          </p>
          <p>
            Warna mengikuti kelompok yang paling beririsan dengan K-Means. Nomor
            pada legenda dan hasil uji mengikuti keluaran asli setiap metode.
            Kelompok kecil beranggotakan dua dan tiga provinsi perlu ditafsirkan
            dengan hati-hati.
          </p>
          <p>
            Sumber data berasal dari sembilan tabel BPS 2024 yang digunakan
            dalam penelitian.{" "}
            <a href="https://github.com/denyherianto/indonesia-geojson-topojson-maps-with-38-provinces">
              Sumber batas wilayah
            </a>{" "}
            ·{" "}
            <a href="./results.json" download>
              Unduh hasil R (JSON)
            </a>
          </p>
        </section>
      </main>
      <dialog
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
        aria-label="Profil provinsi"
      >
        {selected && (
          <article>
            <button
              className="close"
              aria-label="Tutup"
              onClick={() => dialog.current.close()}
            >
              <X />
            </button>
            <h2>{title(selected.Provinsi)}</h2>
            <p>
              {methods
                .map((name, i) => name + " C" + selected[keys[i]])
                .join(" · ")}
            </p>
            <GridTable
              headers={[
                "Indikator",
                "Provinsi",
                "Z",
                "Median 38 provinsi",
                "Rerata C" + selected[keys[m]] + " · " + methods[m],
              ]}
              rows={Object.entries(indicators).map(([key, [label]]) => [
                label,
                value(selected[key], key),
                fmt(z(data, selected, key)),
                value(
                  data.descriptive.find((d) => d.Variabel === key).Median,
                  key,
                ),
                value(
                  mean(
                    data.rows.filter((r) => r[keys[m]] === selected[keys[m]]),
                    key,
                  ),
                  key,
                ),
              ])}
            />
            <p>
              Pencilan IQR ·{" "}
              {data.outliers
                .filter((d) => d.Provinsi === selected.Provinsi)
                .map((d) => abbreviations[d.Variabel])
                .join(", ") || "Tidak ada"}
              <br />
              PC1 {fmt(selected.PC1)} · PC2 {fmt(selected.PC2)}
            </p>
          </article>
        )}
      </dialog>
    </>
  );
}
