import json
import re
from pathlib import Path

import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / "data_raw"
OUT_DIR = ROOT / "public" / "data"

LAEI_XLSX = RAW_DIR / "Dec2022_AQExceedingPop_RoadStats_LAEI2019.xlsx"
IMD_XLSX = RAW_DIR / "ID_2019_for_London.xlsx"
OUT_JSON = OUT_DIR / "metrics.json"

YEARS = [2013, 2016, 2019, 2025, 2030]


def norm_name(s: str) -> str:
    s = s.lower().strip().replace("&", "and")
    s = re.sub(r"[^a-z0-9 ]", "", s)
    s = re.sub(r"\s+", " ", s)
    return s


def parse_concentration_table(xlsx_path: Path, sheet: str) -> pd.DataFrame:
    raw = pd.read_excel(xlsx_path, sheet_name=sheet, header=None)

    idx = raw.index[raw.iloc[:, 0].astype(str).str.startswith("limit", na=False)][0]
    header_row = raw.iloc[idx + 1]

    borough_col = 1

    candidates = []
    for col_idx, cell in header_row.items():
        if not isinstance(cell, str):
            continue
        s = cell.strip()
        if not s.startswith("LAEI"):
            continue
        if "2013" in s:
            candidates.append((2013, col_idx))
        elif "2016" in s:
            candidates.append((2016, col_idx))
        elif ("baseline" in s) and ("2019" in s):
            candidates.append((2019, col_idx))
        elif "2025" in s:
            candidates.append((2025, col_idx))
        elif "2030" in s:
            candidates.append((2030, col_idx))

    year_to_col = {}
    for year, col_idx in sorted(candidates, key=lambda x: x[1]):
        year_to_col.setdefault(year, col_idx)

    cols = [borough_col] + [year_to_col[y] for y in YEARS]

    block = raw.iloc[idx + 2 :, :].copy()
    first_blank = block.index[block.iloc[:, borough_col].isna()].min()
    if pd.notna(first_blank):
        block = raw.iloc[idx + 2 : first_blank, :].copy()

    df = block.iloc[:, cols].copy()
    df.columns = ["borough"] + YEARS

    df = df[df["borough"].notna()].copy()
    df["borough"] = df["borough"].astype(str).str.strip()

    for y in YEARS:
        df[y] = pd.to_numeric(df[y], errors="coerce")

    df = df[df["borough"] != "Greater London"].copy()

    tidy = (
        df.melt(id_vars=["borough"], var_name="year", value_name="value")
        .dropna(subset=["value"])
        .assign(year=lambda d: d["year"].astype(int))
    )
    return tidy


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    if not LAEI_XLSX.exists():
        raise FileNotFoundError(f"Missing: {LAEI_XLSX}")
    if not IMD_XLSX.exists():
        raise FileNotFoundError(f"Missing: {IMD_XLSX}")

    imd = pd.read_excel(IMD_XLSX, sheet_name="Borough summary measures")
    imd.columns = [c.strip() for c in imd.columns]
    imd = imd.rename(
        columns={
            "Local Authority District code (2019)": "gss_code",
            "Local Authority District name (2019)": "borough_name",
            "IMD - Average score": "imd_score",
        }
    )[["gss_code", "borough_name", "imd_score"]].copy()

    imd["norm"] = imd["borough_name"].map(norm_name)
    name_to_code = dict(zip(imd["norm"], imd["gss_code"]))
    code_to_imd = dict(zip(imd["gss_code"], imd["imd_score"]))

    no2 = parse_concentration_table(LAEI_XLSX, "Population_NO2")
    pm25 = parse_concentration_table(LAEI_XLSX, "Population_PM2.5")

    def attach(tidy: pd.DataFrame, pollutant: str) -> pd.DataFrame:
        tidy = tidy.copy()
        tidy["gss_code"] = tidy["borough"].map(lambda n: name_to_code[norm_name(n)])
        tidy["imd_score"] = tidy["gss_code"].map(code_to_imd)
        tidy["pollutant"] = pollutant
        return tidy[["gss_code", "borough", "pollutant", "year", "value", "imd_score"]]

    out = pd.concat([attach(no2, "NO2"), attach(pm25, "PM25")], ignore_index=True)

    records = out.to_dict(orient="records")
    OUT_JSON.write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"✅ Wrote {OUT_JSON} with {len(records)} rows")


if __name__ == "__main__":
    main()