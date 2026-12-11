import argparse
import os
import numpy as np
import pandas as pd
import psycopg2
from sklearn.linear_model import PoissonRegressor
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

DB_CONFIG = {
    "host": os.getenv("DB_HOST", "db"),
    "port": int(os.getenv("DB_PORT", "5432")),
    "dbname": os.getenv("DB_NAME", "ogrod_db"),
    "user": os.getenv("DB_USER", "postgres"),
    "password": os.getenv("DB_PASSWORD", "password"),
}


def detect_is_service(df: pd.DataFrame) -> pd.Series:
    """Spójna z backendem i frontendem klasyfikacja usług vs sprzętu."""
    cat_id = df["category_id"].fillna(0).astype(int)
    name = df.get("item_name", pd.Series("", index=df.index)).fillna("").str.lower()
    cat_desc = df.get("category_description", pd.Series("", index=df.index)).fillna("").str.lower()
    return (
        ((cat_id >= 10) & (cat_id < 50))
        | name.str.startswith("usługa")
        | cat_desc.str.contains("usług", regex=False)
    ).astype(int)


def build_design_matrix(
    df_in: pd.DataFrame,
    item_cols=None,
    cat_cols=None,
    month_cols=None,
):
    """Buduje macierz cech: efekty pozycji/kategorii, sezonowość Fouriera oraz trend czasowy."""
    df_f = df_in.copy()
    df_f["log_price"] = np.log1p(df_f["price"].clip(lower=0))

    for k in (1, 2):
        df_f[f"sin_{k}"] = np.sin(2.0 * np.pi * k * df_f["month"] / 12.0)
        df_f[f"cos_{k}"] = np.cos(2.0 * np.pi * k * df_f["month"] / 12.0)

    item_d = pd.get_dummies(df_f["item_id"], prefix="item", dtype=float)
    if item_cols is not None:
        item_d = item_d.reindex(columns=item_cols, fill_value=0.0)

    cat_d = pd.get_dummies(df_f["category_id"], prefix="cat", dtype=float)
    if cat_cols is not None:
        cat_d = cat_d.reindex(columns=cat_cols, fill_value=0.0)

    month_d = pd.get_dummies(df_f["month"], prefix="m", dtype=float)
    if month_cols is not None:
        month_d = month_d.reindex(columns=month_cols, fill_value=0.0)

    interactions = {}
    for col in item_d.columns:
        for trig in ("sin_1", "cos_1", "sin_2", "cos_2"):
            interactions[f"{col}_{trig}"] = item_d[col] * df_f[trig]
    for col in cat_d.columns:
        for trig in ("sin_1", "cos_1", "sin_2", "cos_2"):
            interactions[f"{col}_{trig}"] = cat_d[col] * df_f[trig]

    X = pd.concat(
        [
            item_d,
            cat_d,
            month_d,
            pd.DataFrame(interactions, index=df_f.index),
            df_f[["is_service", "log_price", "quantity", "t_years"]],
        ],
        axis=1,
    )
    return X, list(item_d.columns), list(cat_d.columns), list(month_d.columns)


def load_data_from_csv() -> tuple[pd.DataFrame, pd.DataFrame]:
    csv_path = os.path.join(BASE_DIR, "synthetic_reservations.csv")
    raw = pd.read_csv(csv_path)
    completed = raw[raw["status"] == "COMPLETED"].copy()

    raw_monthly = (
        completed.groupby(["item_id", "period_month"])
        .agg(demand=("id", "count"), total_hours=("rental_hours", "sum"))
        .reset_index()
    )
    items_df = (
        raw[["item_id", "category_id", "item_name", "unit_price", "quantity"]]
        .drop_duplicates(subset=["item_id"])
        .rename(columns={"unit_price": "price"})
        .sort_values("item_id")
        .reset_index(drop=True)
    )
    items_df["category_description"] = np.where(items_df["item_id"] >= 10, "usługi", "sprzęt")
    return raw_monthly, items_df


def load_data_from_db(conn) -> tuple[pd.DataFrame, pd.DataFrame]:
    query_res = """
        SELECT
            r.id,
            r.item_id,
            TO_CHAR(r.start_time, 'YYYY-MM') AS period_month,
            GREATEST(EXTRACT(EPOCH FROM (r.end_time - r.start_time)) / 3600.0, 1.0) AS rental_hours
        FROM reservations r
        WHERE r.status = 'COMPLETED'
          AND r.item_id IS NOT NULL
    """
    db_res = pd.read_sql(query_res, conn)
    items_df = pd.read_sql(
        """
        SELECT
            i.id AS item_id,
            i.category_id,
            i.name AS item_name,
            c.description AS category_description,
            i.price,
            COALESCE(i.quantity, 1) AS quantity
        FROM items i
        LEFT JOIN categories c ON c.id = i.category_id
        ORDER BY i.id
        """,
        conn,
    )

    # Jeśli w bazie jest mniej niż 12 miesięcy historii (np. świeża baza bez importu synthetic_reservations.sql),
    # uzupełniamy bazę historyczną z synthetic_reservations.csv, łącząc ją z nowymi rekordami w DB.
    distinct_months = db_res["period_month"].nunique() if not db_res.empty else 0
    if distinct_months < 12:
        csv_path = os.path.join(BASE_DIR, "synthetic_reservations.csv")
        if os.path.exists(csv_path):
            csv_raw = pd.read_csv(csv_path)
            csv_comp = csv_raw[csv_raw["status"] == "COMPLETED"][
                ["id", "item_id", "period_month", "rental_hours"]
            ].copy()
            if not db_res.empty:
                db_ids = set(db_res["id"].astype(int))
                csv_comp = csv_comp[~csv_comp["id"].astype(int).isin(db_ids)]
                merged = pd.concat([csv_comp, db_res], ignore_index=True)
            else:
                merged = csv_comp
        else:
            merged = db_res
    else:
        merged = db_res

    if merged.empty:
        return pd.DataFrame(columns=["item_id", "period_month", "demand", "total_hours"]), items_df

    raw_monthly = (
        merged.groupby(["item_id", "period_month"])
        .agg(demand=("id", "count"), total_hours=("rental_hours", "sum"))
        .reset_index()
    )
    return raw_monthly, items_df


def prepare_monthly_and_forecast(raw_monthly: pd.DataFrame, items_df: pd.DataFrame):
    all_items = items_df["item_id"].unique()
    all_periods = sorted(raw_monthly["period_month"].unique())
    grid = pd.MultiIndex.from_product(
        [all_items, all_periods], names=["item_id", "period_month"]
    ).to_frame(index=False)

    monthly = grid.merge(raw_monthly, on=["item_id", "period_month"], how="left").fillna(
        {"demand": 0, "total_hours": 0.0}
    )
    monthly = monthly.merge(items_df, on="item_id", how="left")
    monthly["demand"] = monthly["demand"].astype(int)
    monthly["total_hours"] = monthly["total_hours"].astype(float)
    monthly["month"] = monthly["period_month"].str[5:].astype(int)
    monthly["category_id"] = monthly["category_id"].fillna(0).astype(int)
    monthly["price"] = monthly["price"].fillna(0).astype(float)
    monthly["quantity"] = monthly["quantity"].fillna(1).astype(int)
    monthly["is_service"] = detect_is_service(monthly)

    # Sprzęt: 30 dni * 24 h * szt., usługi: 22 dni robocze * 8 h * ekipy
    max_hours = np.where(monthly["is_service"] == 0, monthly["quantity"] * 720.0, monthly["quantity"] * 176.0)
    monthly["utilization_rate"] = (monthly["total_hours"] / max_hours * 100.0).clip(0, 100).round(2)

    # Korekta o nasycenie obłożenia (>65%): model uczy się faktycznego możliwego popytu,
    # nie zaniżonego przez historyczny brak wolnych zasobów w szczycie sezonu.
    util_excess = np.maximum(0.0, monthly["utilization_rate"] - 65.0) / 35.0
    monthly["effective_demand"] = monthly["demand"] * (1.0 + 0.30 * util_excess)

    monthly = monthly.sort_values(["item_id", "period_month"]).reset_index(drop=True)
    sorted_periods = sorted(monthly["period_month"].unique())
    period_to_idx = {p: i for i, p in enumerate(sorted_periods)}
    monthly["t_years"] = monthly["period_month"].map(period_to_idx) / 12.0

    # Trening modelu Regresji Poissona (GLM z funkcją wiążącą log)
    X_train, item_cols, cat_cols, month_cols = build_design_matrix(monthly)
    y_train = monthly["effective_demand"].values

    model = make_pipeline(StandardScaler(), PoissonRegressor(alpha=0.1, max_iter=1000))
    model.fit(X_train, y_train)

    # Prognoza na kolejne 12 miesięcy od bieżącego miesiąca kalendarzowego
    current_period = pd.Period.now(freq="M")
    future_months = pd.period_range(current_period + 1, periods=12, freq="M").astype(str)

    base_period = pd.Period(sorted_periods[0], freq="M")
    future_rows = []
    for fm in future_months:
        fm_period = pd.Period(fm, freq="M")
        months_since_start = (fm_period.year - base_period.year) * 12 + (fm_period.month - base_period.month)
        step_df = items_df.copy()
        step_df["period_month"] = fm
        step_df["month"] = fm_period.month
        step_df["category_id"] = step_df["category_id"].fillna(0).astype(int)
        step_df["price"] = step_df["price"].fillna(0).astype(float)
        step_df["quantity"] = step_df["quantity"].fillna(1).astype(int)
        step_df["is_service"] = detect_is_service(step_df)
        step_df["t_years"] = months_since_start / 12.0
        future_rows.append(step_df)

    future_df = pd.concat(future_rows, ignore_index=True)
    X_future, _, _, _ = build_design_matrix(future_df, item_cols, cat_cols, month_cols)
    preds = np.round(np.clip(model.predict(X_future), 0, None)).astype(int)
    future_df["forecasted_demand"] = preds

    future = future_df[["item_id", "period_month", "forecasted_demand"]].sort_values(
        ["item_id", "period_month"]
    )
    return monthly, future, future_months


def export_sql(monthly: pd.DataFrame, future: pd.DataFrame, sql_paths: list[str]):
    columns = "item_id, total_rental_hours, utilization_rate, month, forecasted_demand"
    for path in sql_paths:
        with open(path, "w", encoding="utf-8") as f:
            f.write("BEGIN;\nTRUNCATE TABLE equipment_analytics RESTART IDENTITY;\n")
            for r in monthly.itertuples():
                f.write(
                    f"INSERT INTO equipment_analytics ({columns}) VALUES "
                    f"({int(r.item_id)}, {r.total_hours:.2f}, {r.utilization_rate:.2f}, "
                    f"'{r.period_month}', {int(r.demand)});\n"
                )
            for r in future.itertuples():
                f.write(
                    f"INSERT INTO equipment_analytics ({columns}) VALUES "
                    f"({int(r.item_id)}, NULL, NULL, '{r.period_month}', {int(r.forecasted_demand)});\n"
                )
            f.write("COMMIT;\n")


def main():
    parser = argparse.ArgumentParser(description="Prognozowanie popytu (PoissonRegressor)")
    parser.add_argument(
        "--export-sql",
        action="store_true",
        help="Zapisz wyniki do plików SQL na podstawie CSV zamiast łączyć się z bazą PostgreSQL.",
    )
    args = parser.parse_args()

    if args.export_sql:
        raw_monthly, items_df = load_data_from_csv()
        monthly, future, future_months = prepare_monthly_and_forecast(raw_monthly, items_df)
        backend_sql = os.path.abspath(
            os.path.join(BASE_DIR, "..", "backend", "src", "main", "resources", "equipment_analytics.sql")
        )
        ml_sql = os.path.join(BASE_DIR, "equipment_analytics.sql")
        export_sql(monthly, future, [ml_sql, backend_sql])
        print(f"Wyeksportowano analitykę i prognozę ({future_months[0]} .. {future_months[-1]}) do SQL.")
        return

    conn = psycopg2.connect(**DB_CONFIG)
    raw_monthly, items_df = load_data_from_db(conn)

    if raw_monthly.empty or items_df.empty:
        print("Brak ukończonych rezerwacji w bazie do przeliczenia prognozy.")
        conn.close()
        return

    monthly, future, future_months = prepare_monthly_and_forecast(raw_monthly, items_df)

    cur = conn.cursor()
    cur.execute("TRUNCATE TABLE equipment_analytics RESTART IDENTITY;")

    for r in monthly.itertuples():
        cur.execute(
            """
            INSERT INTO equipment_analytics (item_id, total_rental_hours, utilization_rate, month, forecasted_demand)
            VALUES (%s, %s, %s, %s, %s)
            """,
            (int(r.item_id), round(r.total_hours, 2), float(r.utilization_rate), r.period_month, int(r.demand)),
        )

    for r in future.itertuples():
        cur.execute(
            """
            INSERT INTO equipment_analytics (item_id, total_rental_hours, utilization_rate, month, forecasted_demand)
            VALUES (%s, NULL, NULL, %s, %s)
            """,
            (int(r.item_id), r.period_month, int(r.forecasted_demand)),
        )

    conn.commit()
    cur.close()
    conn.close()
    print(f"Zaktualizowano prognozę dla okresu {future_months[0]} .. {future_months[-1]}.")


if __name__ == "__main__":
    main()
