import pandas as pd


class POEParser:
    """Parse POE CSV/XLSX report files into list of row dicts."""

    def parse(self, file_path: str) -> list[dict]:
        if file_path.endswith(".xlsx") or file_path.endswith(".xls"):
            df = pd.read_excel(file_path, engine="openpyxl")
        else:
            # Try UTF-8, fall back to latin-1
            try:
                df = pd.read_csv(file_path, encoding="utf-8")
            except UnicodeDecodeError:
                df = pd.read_csv(file_path, encoding="latin-1")

        # Normalize column names
        df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]

        # Drop rows where search_term is empty
        if "search_term" in df.columns:
            df = df[df["search_term"].notna() & (df["search_term"].astype(str).str.strip() != "")]

        return df.to_dict(orient="records")

    def get_preview(self, file_path: str, max_rows: int = 50) -> tuple[list[str], list[list]]:
        """Return (columns, rows) for table preview."""
        records = self.parse(file_path)
        if not records:
            return [], []
        cols = list(records[0].keys())
        rows = [[str(r.get(c, "")) for c in cols] for r in records[:max_rows]]
        return cols, rows
