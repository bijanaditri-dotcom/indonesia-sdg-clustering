library(dplyr)
library(tidyr)
library(cluster)
library(factoextra)
set.seed(123)
folder <- Sys.getenv("DATA_DIR", "data")
provs_38 <- c(
  "ACEH", "SUMATERA UTARA", "SUMATERA BARAT", "RIAU", "JAMBI",
  "SUMATERA SELATAN", "BENGKULU", "LAMPUNG",
  "KEPULAUAN BANGKA BELITUNG", "KEPULAUAN RIAU",
  "DKI JAKARTA", "JAWA BARAT", "JAWA TENGAH",
  "DI YOGYAKARTA", "JAWA TIMUR", "BANTEN", "BALI",
  "NUSA TENGGARA BARAT", "NUSA TENGGARA TIMUR",
  "KALIMANTAN BARAT", "KALIMANTAN TENGAH",
  "KALIMANTAN SELATAN", "KALIMANTAN TIMUR",
  "KALIMANTAN UTARA", "SULAWESI UTARA",
  "SULAWESI TENGAH", "SULAWESI SELATAN",
  "SULAWESI TENGGARA", "GORONTALO", "SULAWESI BARAT",
  "MALUKU", "MALUKU UTARA", "PAPUA BARAT",
  "PAPUA BARAT DAYA", "PAPUA", "PAPUA SELATAN",
  "PAPUA TENGAH", "PAPUA PEGUNUNGAN"
)

# ------------------------------------------------------------
# 1.2. Normalisasi nama provinsi
# ------------------------------------------------------------

clean_prov <- function(x) {
  x <- stringr::str_squish(toupper(as.character(x)))
  x <- stringr::str_replace_all(x, "^KEP\\.\\s+", "KEPULAUAN ")
  x <- ifelse(x == "D I YOGYAKARTA", "DI YOGYAKARTA", x)

  ifelse(x %in% provs_38, x, NA_character_)
}
read_prov_table <- function(file, header, var_name, upper_only = FALSE) {
  raw <- readxl::read_excel(file.path(folder, file), col_names = FALSE,
                            col_types = "text", .name_repair = "minimal")
  labels <- stringr::str_squish(as.character(raw[[1]]))
  prov <- clean_prov(labels)
  if (upper_only) prov[labels != toupper(labels) & !is.na(labels)] <- NA_character_

  # The P0 table repeats each semester under three merged headings.
  headers <- as.matrix(raw[seq_len(which(!is.na(prov))[1] - 1), , drop = FALSE])
  col_idx <- which(apply(headers, 2, function(x) any(trimws(x) == header, na.rm = TRUE)))
  if (var_name == "p0_sep24") {
    total <- which(headers == "Jumlah", arr.ind = TRUE)
    stopifnot(nrow(total) == 1)
    col_idx <- col_idx[col_idx > total[1, "col"]]
  }
  stopifnot(length(col_idx) == 1)

  # The province precedes Boalemo. The district follows it.
  if (var_name == "idg_24") {
    candidates <- which(prov == "GORONTALO")
    boundary <- candidates[labels[candidates + 1] == "BOALEMO"]
    stopifnot(length(boundary) == 1, !is.na(boundary))
    prov[setdiff(candidates, boundary)] <- NA_character_
  }
  keep <- !is.na(prov)
  out <- data.frame(prov = prov[keep], val = as.numeric(raw[[col_idx]][keep]))
  stopifnot(!anyDuplicated(out$prov), setequal(out$prov, provs_38), all(is.finite(out$val)))
  names(out)[2] <- var_name
  out
}

d_p0 <- read_prov_table(
  "Persentase Penduduk Miskin (P0) Menurut Provinsi dan Daerah, 2024.xlsx",
  "Semester 2 (September)", "p0_sep24"
)

d_gk <- read_prov_table(
  "Jumlah dan Persentase Penduduk Miskin Menurut Provinsi, 2024.xlsx",
  "Garis Kemiskinan - September (Rp)", "gk_sep24"
)

d_hls <- read_prov_table(
  "[Metode Baru] Harapan Lama Sekolah, 2024.xlsx",
  "2024", "hls_24", upper_only = TRUE
)

d_rls <- read_prov_table(
  "[Metode Baru] Rata-rata Lama Sekolah, 2024.xlsx",
  "2024", "rls_24", upper_only = TRUE
)

d_tpak <- read_prov_table(
  "Persentase Angkatan Kerja Terhadap Penduduk Usia Kerja (TPAK) menurut Provinsi, 2024.xlsx",
  "Agustus", "tpak_agt24"
)

d_ipg <- read_prov_table(
  "Indeks Pembangunan Gender (IPG), 2024.xlsx",
  "2024", "ipg_24", upper_only = TRUE
)

d_idg <- read_prov_table(
  "Indeks Pemberdayaan Gender (IDG), 2024.xlsx",
  "2024", "idg_24", upper_only = TRUE
)

d_tpt <- read_prov_table(
  "Tingkat Pengangguran Terbuka (TPT) dan Tingkat Partisipasi Angkatan Kerja (TPAK) Menurut Provinsi, 2024.xlsx",
  "Tingkat Pengangguran Terbuka (TPT) - Agustus", "tpt_agt24"
)

d_inf <- read_prov_table(
  "Proporsi Lapangan Kerja Informal Menurut Provinsi, 2024.xlsx",
  "2024", "informal_24"
)


# ------------------------------------------------------------
# 1.5. Menggabungkan data 38 provinsi
# ------------------------------------------------------------

master_df <- data.frame(
  prov = provs_38,
  stringsAsFactors = FALSE
) %>%
  left_join(d_p0, by = "prov") %>%
  left_join(d_gk, by = "prov") %>%
  left_join(d_hls, by = "prov") %>%
  left_join(d_rls, by = "prov") %>%
  left_join(d_tpak, by = "prov") %>%
  left_join(d_ipg, by = "prov") %>%
  left_join(d_idg, by = "prov") %>%
  left_join(d_tpt, by = "prov") %>%
  left_join(d_inf, by = "prov")
X_num <- master_df %>%
  select(-prov) %>%
  as.data.frame()

rownames(X_num) <- master_df$prov


# ------------------------------------------------------------
# 2.2. Identifikasi outlier menggunakan metode IQR
# ------------------------------------------------------------

data_long <- X_num %>%
  as.data.frame() %>%
  tibble::rownames_to_column("Provinsi") %>%
  pivot_longer(
    cols = -Provinsi,
    names_to = "Variabel",
    values_to = "Nilai"
  )

hasil_iqr <- data_long %>%
  group_by(Variabel) %>%
  summarise(
    Q1 = quantile(Nilai, 0.25, na.rm = TRUE),
    Q3 = quantile(Nilai, 0.75, na.rm = TRUE),
    IQR_value = IQR(Nilai, na.rm = TRUE),
    Batas_Bawah = Q1 - 1.5 * IQR_value,
    Batas_Atas = Q3 + 1.5 * IQR_value,
    Jumlah_Outlier = sum(
      Nilai < Batas_Bawah | Nilai > Batas_Atas,
      na.rm = TRUE
    ),
    .groups = "drop"
  )

cat("\n===== HASIL IDENTIFIKASI OUTLIER IQR =====\n")
print(hasil_iqr)

data_outlier <- data_long %>%
  left_join(hasil_iqr, by = "Variabel") %>%
  filter(
    Nilai < Batas_Bawah |
      Nilai > Batas_Atas
  ) %>%
  select(Provinsi, Variabel, Nilai)
X_scaled <- scale(X_num)
hasil_deskriptif <- data.frame(
  Variabel = colnames(X_num),
  Mean = sapply(X_num, mean),
  Median = sapply(X_num, median),
  SD = sapply(X_num, sd),
  Minimum = sapply(X_num, min),
  Maksimum = sapply(X_num, max),
  Skewness = sapply(X_num, psych::skew)
)
cor_mat <- cor(X_num, use = "complete.obs")
hasil_kmo <- psych::KMO(cor_mat)
hasil_bartlett <- psych::cortest.bartlett(
  cor_mat,
  n = nrow(X_num)
)
hasil_hopkins <- factoextra::get_clust_tendency(
  X_scaled,
  n = nrow(X_scaled) - 1,
  graph = FALSE
)
pca_res <- prcomp(
  X_scaled,
  center = FALSE,
  scale. = FALSE
)
eigen_pca <- factoextra::get_eigenvalue(pca_res)
n_pc <- sum(eigen_pca$eigenvalue > 1)
pca_scores <- as.data.frame(
  pca_res$x[, 1:n_pc, drop = FALSE]
)
d_pca <- dist(pca_scores)

# ------------------------------------------------------------
# 5.1. Fungsi Davies-Bouldin Index (DBI)
# ------------------------------------------------------------

hitung_DBI <- function(x, cl) {

  x <- as.matrix(x)
  cl <- as.integer(as.factor(cl))
  kelompok <- sort(unique(cl))
  k <- length(kelompok)

  centroid <- lapply(
    kelompok,
    function(g) colMeans(x[cl == g, , drop = FALSE])
  )

  S <- sapply(seq_along(kelompok), function(i) {
    Xi <- x[cl == kelompok[i], , drop = FALSE]

    jarak <- sqrt(
      rowSums(sweep(Xi, 2, centroid[[i]], "-")^2)
    )

    mean(jarak)
  })

  centroid_mat <- do.call(rbind, centroid)
  M <- as.matrix(dist(centroid_mat))

  R <- matrix(NA_real_, k, k)

  for (i in 1:k) {
    for (j in 1:k) {
      if (i != j) {
        R[i, j] <- (S[i] + S[j]) / M[i, j]
      }
    }
  }

  mean(apply(R, 1, max, na.rm = TRUE))
}


# ------------------------------------------------------------
# 5.2. Fungsi Calinski-Harabasz Index (CHI)
# ------------------------------------------------------------

hitung_CHI <- function(x, cl) {

  x <- as.matrix(x)
  cl <- as.integer(as.factor(cl))

  kelompok <- sort(unique(cl))
  k <- length(kelompok)
  n <- nrow(x)

  pusat_global <- colMeans(x)

  SSW <- 0
  SSB <- 0

  for (g in kelompok) {

    Xi <- x[cl == g, , drop = FALSE]
    pusat_cluster <- colMeans(Xi)

    SSW <- SSW + sum(
      rowSums(sweep(Xi, 2, pusat_cluster, "-")^2)
    )

    SSB <- SSB + nrow(Xi) *
      sum((pusat_cluster - pusat_global)^2)
  }

  (SSB / (k - 1)) / (SSW / (n - k))
}


# ------------------------------------------------------------
# 5.3. Fungsi evaluasi clustering
# ------------------------------------------------------------

evaluasi_cluster <- function(x, cl, metode, k) {

  sil <- silhouette(
    as.integer(as.factor(cl)),
    dist(x)
  )

  data.frame(
    Metode = metode,
    k = k,
    Silhouette = mean(sil[, 3]),
    DBI = hitung_DBI(x, cl),
    CHI = hitung_CHI(x, cl),
    Ukuran_Cluster = paste(
      sort(as.integer(table(cl))),
      collapse = "-"
    )
  )
}


# ------------------------------------------------------------
# 5.4. Pembentukan dan evaluasi seluruh metode
# ------------------------------------------------------------

ward_model <- hclust(
  d_pca,
  method = "ward.D2"
)

hasil_perbandingan <- list()
hasil_model <- list()

for (k in 2:6) {

  # PCA + K-Means
  set.seed(123)

  km <- kmeans(
    pca_scores,
    centers = k,
    nstart = 100,
    iter.max = 100
  )

  # PCA + K-Medoids
  pam <- cluster::pam(
    pca_scores,
    k = k,
    metric = "euclidean",
    stand = FALSE
  )

  # PCA + Ward
  ward <- cutree(
    ward_model,
    k = k
  )

  # Simpan keanggotaan cluster
  hasil_model[[paste0("k", k)]] <- list(
    KMeans = km$cluster,
    KMedoids = pam$clustering,
    Ward = ward
  )

  # Evaluasi setiap metode
  hasil_perbandingan[[paste0("KM_", k)]] <-
    evaluasi_cluster(
      pca_scores, km$cluster,
      "PCA + K-Means", k
    )

  hasil_perbandingan[[paste0("PAM_", k)]] <-
    evaluasi_cluster(
      pca_scores, pam$clustering,
      "PCA + K-Medoids", k
    )

  hasil_perbandingan[[paste0("Ward_", k)]] <-
    evaluasi_cluster(
      pca_scores, ward,
      "PCA + Ward", k
    )
}

hasil_perbandingan <- bind_rows(hasil_perbandingan)
k_final <- 4

# ------------------------------------------------------------
# 6.1. PCA + K-Means
# ------------------------------------------------------------

set.seed(123)

km_pca <- kmeans(
  pca_scores,
  centers = k_final,
  nstart = 100,
  iter.max = 100
)

cluster_km <- km_pca$cluster


# ------------------------------------------------------------
# 6.2. PCA + K-Medoids
# ------------------------------------------------------------

pam_pca <- cluster::pam(
  pca_scores,
  k = k_final,
  metric = "euclidean",
  stand = FALSE
)

cluster_pam <- pam_pca$clustering


# ------------------------------------------------------------
# 6.3. PCA + Ward
# ------------------------------------------------------------

cluster_ward <- cutree(
  ward_model,
  k = k_final
)


# ------------------------------------------------------------
# 6.4. Keanggotaan dan ukuran cluster
# ------------------------------------------------------------

hasil_cluster <- data.frame(
  Provinsi = rownames(X_num),
  PCA_KMeans = as.integer(cluster_km),
  PCA_KMedoids = as.integer(cluster_pam),
  PCA_Ward = as.integer(cluster_ward))
uji_beda <- function(data, cluster, nama_metode) {

  hasil <- lapply(
    colnames(data),
    function(var) {

      nilai <- data[[var]]
      kelompok <- factor(cluster)

      ringkasan <- data.frame(
        Cluster = kelompok,
        Nilai = nilai
      ) %>%
        group_by(Cluster) %>%
        summarise(
          Median = median(Nilai, na.rm = TRUE),
          Q1 = quantile(Nilai, 0.25, na.rm = TRUE),
          Q3 = quantile(Nilai, 0.75, na.rm = TRUE),
          IQR = IQR(Nilai, na.rm = TRUE),
          .groups = "drop"
        )

      p <- kruskal.test(
        nilai ~ kelompok
      )$p.value

      data.frame(
        Variabel = var,
        Median_C1 = ringkasan$Median[1],
        Q1_C1 = ringkasan$Q1[1],
        Q3_C1 = ringkasan$Q3[1],
        IQR_C1 = ringkasan$IQR[1],
        Median_C2 = ringkasan$Median[2],
        Q1_C2 = ringkasan$Q1[2],
        Q3_C2 = ringkasan$Q3[2],
        IQR_C2 = ringkasan$IQR[2],
        Median_C3 = ringkasan$Median[3],
        Q1_C3 = ringkasan$Q1[3],
        Q3_C3 = ringkasan$Q3[3],
        IQR_C3 = ringkasan$IQR[3],
        Median_C4 = ringkasan$Median[4],
        Q1_C4 = ringkasan$Q1[4],
        Q3_C4 = ringkasan$Q3[4],
        IQR_C4 = ringkasan$IQR[4],
        P_Value = p
      )
    }
  )

  hasil <- bind_rows(hasil)
  rownames(hasil) <- NULL

  hasil$P_Adjusted <- p.adjust(
    hasil$P_Value,
    method = "BH"
  )

  hasil$Metode <- nama_metode

  hasil$Keputusan <- ifelse(
    hasil$P_Adjusted < 0.05,
    "Berbeda signifikan",
    "Tidak berbeda signifikan"
  )

  hasil
}


# ------------------------------------------------------------
# 8.2. Uji PCA + K-Means
# ------------------------------------------------------------

hasil_uji_km <- uji_beda(
  X_num,
  cluster_km,
  "PCA + K-Means"
)


# ------------------------------------------------------------
# 8.3. Uji PCA + K-Medoids
# ------------------------------------------------------------

hasil_uji_pam <- uji_beda(
  X_num,
  cluster_pam,
  "PCA + K-Medoids"
)


# ------------------------------------------------------------
# 8.4. Uji PCA + Ward
# ------------------------------------------------------------

hasil_uji_ward <- uji_beda(
  X_num,
  cluster_ward,
  "PCA + Ward"
)


# ------------------------------------------------------------
# 8.5. Menggabungkan hasil pengujian
# ------------------------------------------------------------

hasil_uji_beda <- bind_rows(
  hasil_uji_km,
  hasil_uji_pam,
  hasil_uji_ward
)
uji_dunn <- function(data, cluster, nama_metode) {

  hasil <- lapply(colnames(data), function(var) {

    df <- data.frame(
      Nilai = data[[var]],
      Cluster = factor(cluster)
    )

    dunn <- FSA::dunnTest(
      Nilai ~ Cluster,
      data = df,
      method = "bh"
    )$res

    dunn$Variabel <- var
    dunn$Metode <- nama_metode

    dunn
  })

  bind_rows(hasil)
}

hasil_dunn <- bind_rows(
  uji_dunn(X_num, cluster_km, "PCA + K-Means"),
  uji_dunn(X_num, cluster_pam, "PCA + K-Medoids"),
  uji_dunn(X_num, cluster_ward, "PCA + Ward")
)

stopifnot(n_pc == 2, nrow(hasil_dunn) == 162, nrow(hasil_perbandingan) == 15,
          abs(sum(eigen_pca$variance.percent[1:2]) - 70.37794) < 0.00001,
          all(cluster_km == c(1,4,2,3)[cluster_pam]),
          sum(cluster_km != c(1,4,2,3)[cluster_ward]) == 2)
output <- list(
  rows = cbind(hasil_cluster, X_num, pca_scores),
  metrics = hasil_perbandingan, eigen = eigen_pca,
  loadings = data.frame(variable = colnames(X_num), pca_res$rotation[,1:2]),
  descriptive = hasil_deskriptif, correlation = cor_mat, outliers = data_outlier,
  kmo = hasil_kmo$MSA, msa = hasil_kmo$MSAi, bartlett = hasil_bartlett,
  # Nilai acuan dari tim peneliti dan hasil komputasi lokal dilacak terpisah.
  hopkins = 0.6518872,
  hopkins_recomputed = hasil_hopkins$hopkins_stat,
  tests = hasil_uji_beda, dunn = hasil_dunn
)
jsonlite::write_json(ward_model[c("merge","height","order")], "ward.json", digits = NA)
jsonlite::write_json(output, "public/results.json", digits = NA, auto_unbox = TRUE, pretty = TRUE)
message("OK: 38 provinces, 15 models, 162 comparisons")
