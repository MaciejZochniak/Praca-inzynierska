import os
import random
from datetime import datetime, timedelta
import numpy as np
import pandas as pd

# Stałe ziarno losowości
random.seed(251253)
np.random.seed(251253)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# ID 1..9: sprzęt ogrodniczy, ID 10..15: usługi ogrodnicze
ITEMS = [
    {"id": 1, "category_id": 1, "name": "Kosiarka spalinowa z napędem RM 248", "price": 90.0, "quantity": 5, "base_demand": 26},
    {"id": 2, "category_id": 1, "name": "Wertykulator spalinowy Combi Care 38", "price": 110.0, "quantity": 4, "base_demand": 18},
    {"id": 3, "category_id": 1, "name": "Traktorek kosiarka TS 138", "price": 280.0, "quantity": 3, "base_demand": 14},
    {"id": 4, "category_id": 2, "name": "Glebogryzarka spalinowa FJ 500", "price": 140.0, "quantity": 5, "base_demand": 22},
    {"id": 5, "category_id": 2, "name": "Zagęszczarka gruntu 90 kg VP 1550", "price": 120.0, "quantity": 4, "base_demand": 17},
    {"id": 6, "category_id": 3, "name": "Pilarka łańcuchowa MS 261", "price": 85.0, "quantity": 6, "base_demand": 24},
    {"id": 7, "category_id": 3, "name": "Nożyce spalinowe do żywopłotu HS 45", "price": 75.0, "quantity": 5, "base_demand": 21},
    {"id": 8, "category_id": 4, "name": "Myjka ciśnieniowa K7 Professional", "price": 95.0, "quantity": 5, "base_demand": 22},
    {"id": 9, "category_id": 4, "name": "Rębak do gałęzi spalinowy RAMBO HC15", "price": 160.0, "quantity": 3, "base_demand": 14},
    {"id": 10, "category_id": 10, "name": "Usługa: Kompleksowe koszenie trawnika", "price": 350.0, "quantity": 4, "base_demand": 18},
    {"id": 11, "category_id": 10, "name": "Usługa: Wertykulacja i aeracja trawnika", "price": 420.0, "quantity": 3, "base_demand": 14},
    {"id": 12, "category_id": 11, "name": "Usługa: Cięcie żywopłotów i formowanie krzewów", "price": 300.0, "quantity": 3, "base_demand": 15},
    {"id": 13, "category_id": 11, "name": "Usługa: Wycinka i cięcie pielęgnacyjne drzew", "price": 600.0, "quantity": 3, "base_demand": 12},
    {"id": 14, "category_id": 12, "name": "Usługa: Zakładanie trawnika z siewu / rolki", "price": 800.0, "quantity": 3, "base_demand": 13},
    {"id": 15, "category_id": 13, "name": "Usługa: Karczowanie i czyszczenie działki", "price": 950.0, "quantity": 3, "base_demand": 11},
]

# Sezonowość popytu w ciągu roku (1 = styczeń, 12 = grudzień)
SEASONALITY = {
    1: 0.08, 2: 0.12, 3: 0.45,
    4: 0.85, 5: 1.00, 6: 0.95,
    7: 0.85, 8: 0.80, 9: 0.70,
    10: 0.45, 11: 0.22, 12: 0.08,
}

# Konta użytkowników i pracowników z data.sql
REGISTERED_CLIENT_IDS = list(range(5, 35))
SERVICE_EMPLOYEE_IDS = [3, 4, 35, 36, 37, 38, 39, 40]  # 8 pracowników usługowych
EQUIPMENT_EMPLOYEE_IDS = [2, 41] # 2 pracowników sprzętowych

GUEST_NAMES = [
    ("Tomasz Zieliński", "t.zielinski@example.com", "501202303"),
    ("Katarzyna Dąbrowska", "k.dabrowska@example.com", "602303404"),
    ("Piotr Szymański", "p.szymanski@example.com", "703404505"),
    ("Magdalena Woźniak", "m.wozniak@example.com", "504505606"),
    ("Łukasz Kozłowski", "l.kozlowski@example.com", "605606707"),
    ("Natalia Jankowska", "n.jankowska@example.com", "706707808"),
    ("Michał Mazur", "m.mazur@example.com", "507808909"),
    ("Joanna Krawczyk", "j.krawczyk@example.com", "608909101"),
]

def generate_synthetic_reservations(start_year=2021, start_month=1, months_count=72):
    """Generuje syntetyczne rezerwacje dla 6 pełnych lat (2021-01 .. 2026-12)."""
    data = []
    # Startujemy od wysokiego ID (100000), aby syntetyczne dane nigdy nie kolidowały z bazą
    reservation_id = 100000
    year, month = start_year, start_month
    booked_items = []      # lista zajętych terminów sprzętu/ekip: (item_id, start, end)
    booked_employees = []  # lista zajętych terminów pracowników: (employee_id, start, end)

    for _ in range(months_count):
        # Prosty wzrost popytu firmy o ok. +5% każdego roku
        year_trend = 1.0 + 0.05 * (year - start_year)

        # Mieszamy kolejność pozycji, żeby wszystkie usługi miały równe szanse na wolne ekipy
        items_in_month = ITEMS.copy()
        random.shuffle(items_in_month)

        for item in items_in_month:
            is_service = item["id"] >= 10

            # Losujemy liczbę zamówień w miesiącu z rozkładu Poissona
            expected_orders = item["base_demand"] * SEASONALITY[month] * year_trend
            orders_in_month = np.random.poisson(lam=expected_orders)

            for _ in range(orders_in_month):
                day = random.randint(1, 26)
                start_hour = random.choice([8, 9, 10, 12, 14])
                start_time = datetime(year, month, day, start_hour, 0)

                if is_service:
                    # Usługi trwają od 1 do 3 dni (8 godzin roboczych dziennie)
                    duration_days = random.choice([1, 1, 2, 3])
                    end_time = (start_time + timedelta(days=duration_days - 1)).replace(hour=16, minute=0)
                    rental_hours = float(duration_days * 8)
                    delivery_type = "DELIVERY"
                    total_price = round(duration_days * item["price"], 2)
                    day_word = "dzień" if duration_days == 1 else "dni"
                    notes = f"Usługa ({duration_days} {day_word})"
                else:
                    # Wynajem sprzętu trwa od 1 do 5 dób (24 godziny na dobę)
                    duration_days = random.choice([1, 1, 2, 2, 3, 5])
                    end_time = start_time + timedelta(days=duration_days)
                    rental_hours = float(duration_days * 24)
                    delivery_type = "DELIVERY" if random.random() < 0.35 else "PICKUP"
                    delivery_cost = 50.0 if delivery_type == "DELIVERY" else 0.0
                    total_price = round(duration_days * item["price"] + delivery_cost, 2)
                    day_word = "dzień" if duration_days == 1 else "dni"
                    notes = f"Wynajem na {duration_days} {day_word} ({delivery_type})"

                # Sprawdzamy, czy w tym terminie jest wolny sprzęt lub pracownik
                busy_qty = sum(
                    1 for b in booked_items if b[0] == item["id"] and b[1] < end_time and b[2] > start_time
                )
                if busy_qty >= item["quantity"]:
                    continue

                if is_service:
                    busy_emps = {b[0] for b in booked_employees if b[1] < end_time and b[2] > start_time}
                    free_emps = [e for e in SERVICE_EMPLOYEE_IDS if e not in busy_emps]
                    if not free_emps:
                        continue
                    assigned_employee_id = random.choice(free_emps)
                else:
                    assigned_employee_id = random.choice(EQUIPMENT_EMPLOYEE_IDS)

                # Część rezerwacji zostaje anulowana (częściej wiosną/jesienią przez pogodę)
                cancel_prob = 0.12 if month in (3, 10, 11) else 0.07
                status = "CANCELLED" if random.random() < cancel_prob else "COMPLETED"

                if status == "COMPLETED":
                    booked_items.append((item["id"], start_time, end_time))
                    if is_service:
                        booked_employees.append((assigned_employee_id, start_time, end_time))

                # 75% zamówień składają klienci z kontem, 25% goście bez logowania
                if random.random() < 0.75:
                    user_id = random.choice(REGISTERED_CLIENT_IDS)
                    guest_name, guest_email, guest_phone = None, None, None
                else:
                    user_id = None
                    guest_name, guest_email, guest_phone = random.choice(GUEST_NAMES)

                created_at = start_time - timedelta(days=random.randint(1, 14))

                data.append({
                    "id": reservation_id,
                    "user_id": user_id,
                    "assigned_employee_id": assigned_employee_id,
                    "guest_name": guest_name,
                    "guest_email": guest_email,
                    "guest_phone": guest_phone,
                    "item_id": item["id"],
                    "category_id": item["category_id"],
                    "item_name": item["name"],
                    "is_service": is_service,
                    "unit_price": item["price"],
                    "quantity": item["quantity"],
                    "year": year,
                    "month": month,
                    "period_month": f"{year}-{month:02d}",
                    "start_time": start_time.strftime("%Y-%m-%d %H:%M:%S"),
                    "end_time": end_time.strftime("%Y-%m-%d %H:%M:%S"),
                    "duration_days": duration_days,
                    "rental_hours": rental_hours,
                    "delivery_type": delivery_type,
                    "total_price": total_price,
                    "realized_revenue": total_price if status == "COMPLETED" else 0.0,
                    "status": status,
                    "customer_notes": notes,
                    "created_at": created_at.strftime("%Y-%m-%d %H:%M:%S"),
                })
                reservation_id += 1

        month += 1
        if month > 12:
            month = 1
            year += 1

    return pd.DataFrame(data).sort_values("id").reset_index(drop=True)


def save_to_sql(df, output_path):
    """Zapisuje rezerwacje jako gotowe zapytania SQL (INSERT ... ON CONFLICT DO NOTHING)."""
    with open(output_path, "w", encoding="utf-8") as f:
        for _, row in df.iterrows():
            notes_escaped = row["customer_notes"].replace("'", "''")
            user_val = str(int(row["user_id"])) if pd.notna(row["user_id"]) else "NULL"
            emp_val = str(int(row["assigned_employee_id"])) if pd.notna(row["assigned_employee_id"]) else "NULL"
            g_name = f"'{row['guest_name']}'" if pd.notna(row["guest_name"]) else "NULL"
            g_email = f"'{row['guest_email']}'" if pd.notna(row["guest_email"]) else "NULL"
            g_phone = f"'{row['guest_phone']}'" if pd.notna(row["guest_phone"]) else "NULL"

            f.write(
                "INSERT INTO reservations (id, user_id, assigned_employee_id, guest_name, guest_email, guest_phone, "
                "item_id, start_time, end_time, total_price, status, customer_notes, created_at) "
                f"VALUES ({row['id']}, {user_val}, {emp_val}, {g_name}, {g_email}, {g_phone}, {row['item_id']}, "
                f"'{row['start_time']}', '{row['end_time']}', {row['total_price']:.2f}, "
                f"'{row['status']}', '{notes_escaped}', '{row['created_at']}') "
                "ON CONFLICT (id) DO NOTHING;\n"
            )
        f.write(
            "\nSELECT setval(pg_get_serial_sequence('reservations', 'id'), "
            "COALESCE((SELECT MAX(id) FROM reservations), 1) + 1, false);\n"
        )


if __name__ == "__main__":
    df = generate_synthetic_reservations(start_year=2021, start_month=1, months_count=72)

    csv_path = os.path.join(BASE_DIR, "synthetic_reservations.csv")
    sql_path = os.path.join(BASE_DIR, "synthetic_reservations.sql")
    df.to_csv(csv_path, index=False, encoding="utf-8")
    save_to_sql(df, sql_path)

    print(f"Wygenerowano {len(df)} rekordów ({df['period_month'].min()} .. {df['period_month'].max()})")
    print("\nLiczba ukończonych zamówień wg pozycji:")
    print(df[df["status"] == "COMPLETED"].groupby(["item_id", "item_name"])["id"].count())
