import React from "react";
import { ChevronDown } from "lucide-react";
const methods = ["K-Means", "K-Medoids", "Ward"];
const keys = ["PCA_KMeans", "PCA_KMedoids", "PCA_Ward"];
const indicators = {
  tpak_agt24: ["Partisipasi angkatan kerja", "%", 8, "Agustus"],
  tpt_agt24: ["Pengangguran terbuka", "%", 8, "Agustus"],
  informal_24: ["Lapangan kerja informal", "%", 8],
  p0_sep24: ["Penduduk miskin", "%", 1, "September"],
  gk_sep24: ["Garis kemiskinan", "Rp", 1, "September"],
  hls_24: ["Harapan lama sekolah", "tahun", 4],
  rls_24: ["Rata-rata lama sekolah", "tahun", 4],
  ipg_24: ["Indeks pembangunan gender", "", 5],
  idg_24: ["Indeks pemberdayaan gender", "", 5],
};
const groups = [1, 2, 3, 4];
const palette = ["#ff795e", "#b4a1f6", "#60cbb1", "#ffce4c"];
const color = (m, c) => palette[(m ? [1, 4, 2, 3][c - 1] : c) - 1];
const fmt = (n, d = 2) =>
  n.toLocaleString("id-ID", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
function value(n, key) {
  const unit = indicators[key][1];
  if (unit === "Rp") return "Rp" + fmt(n, 0);
  return fmt(n) + (unit === "tahun" ? " tahun" : unit);
}
const title = (name) =>
  name
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/^Dki /, "DKI ")
    .replace(/^Di /, "DI ");
const join = (array) => array.map((r) => title(r.Provinsi)).join(", ");
const mean = (rows, key) =>
  rows.reduce((sum, r) => sum + r[key], 0) / rows.length;
const abbreviations = {
  p0_sep24: "P0",
  gk_sep24: "GK",
  hls_24: "HLS",
  rls_24: "RLS",
  tpak_agt24: "TPAK",
  ipg_24: "IPG",
  idg_24: "IDG",
  tpt_agt24: "TPT",
  informal_24: "INF",
};

function Picker({ label, children, ...props }) {
  return (
    <label className="picker">
      <span>{label}</span>
      <select aria-label={label} {...props}>
        {children}
      </select>
      <ChevronDown size={17} />
    </label>
  );
}
function GridTable({ headers, rows }) {
  return (
    <div className="scroll" tabIndex={0}>
      <table>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export {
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
};
