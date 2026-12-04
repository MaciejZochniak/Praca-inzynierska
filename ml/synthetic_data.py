import random
from datetime import datetime, timedelta
import numpy as np
import pandas as pd

random.seed(251253)
np.random.seed(251253)

ITEMS = [
    {"id": 1, "category_id": 1, "name": "Kosiarka spalinowa z napędem RM 248", "price": 90.0},
    {"id": 2, "category_id": 1, "name": "Wertykulator spalinowy Combi Care 38", "price": 110.0},
    {"id": 3, "category_id": 1, "name": "Traktorek kosiarka TS 138", "price": 280.0},
    {"id": 4, "category_id": 2, "name": "Glebogryzarka spalinowa FJ 500", "price": 140.0},
    {"id": 5, "category_id": 2, "name": "Zagęszczarka gruntu 90 kg VP 1550", "price": 120.0},
    {"id": 6, "category_id": 3, "name": "Pilarka łańcuchowa MS 261", "price": 85.0},
    {"id": 7, "category_id": 3, "name": "Nożyce spalinowe do żywopłotu HS 45", "price": 75.0},
    {"id": 8, "category_id": 4, "name": "Myjka ciśnieniowa K7 Professional", "price": 95.0},
    {"id": 9, "category_id": 4, "name": "Rębak do gałęzi spalinowy RAMBO HC15", "price": 160.0},
    {"id": 10, "category_id": 10, "name": "Usługa: Kompleksowe koszenie trawnika", "price": 350.0},
    {"id": 11, "category_id": 10, "name": "Usługa: Wertykulacja i aeracja trawnika", "price": 420.0},
    {"id": 12, "category_id": 11, "name": "Usługa: Cięcie żywopłotów i formowanie krzewów", "price": 300.0},
    {"id": 13, "category_id": 11, "name": "Usługa: Wycinka i cięcie pielęgnacyjne drzew", "price": 600.0},
    {"id": 14, "category_id": 12, "name": "Usługa: Zakładanie trawnika z siewu / rolki", "price": 800.0},
    {"id": 15, "category_id": 13, "name": "Usługa: Karczowanie i czyszczenie działki", "price": 950.0},
]

# Współczynniki sezonowości popytu (1 = styczeń, 12 = grudzień)
SEASONALITY = {
    1: 0.05, 2: 0.10, 3: 0.35,
    4: 0.85, 5: 1.00, 6: 1.00,
    7: 0.90, 8: 0.70, 9: 0.60,
    10: 0.40, 11: 0.20, 12: 0.05
}

# Identyfikatory zarejestrowanych klientów z data.sql
REGISTERED_CLIENT_IDS = list(range(5, 35))

# Dane gości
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

# Funkcja generująca syntetyczne dane rezerwacji dla 4 lat
def generate_synthetic_reservations(start_year=2022, start_month=10, months_count=48):
    data = []
    reservation_id = 200  # zaczyna tworzyc rezerwacje od ID 200

    year, month = start_year, start_month
    quantity = {1: 2, 2: 1, 3: 1, 4: 2, 5: 1, 6: 3, 7: 2, 8: 2, 9: 1}
    booked = []

    for _ in range(months_count):
        season_factor = SEASONALITY[month]

        for item in ITEMS:
            is_service = item["id"] >= 10  # Usługi ID >= 10/ Sprzęt ID <= 9

            if is_service:
                base_demand = 9 if item["price"] <= 450 else 5
            else:
                base_demand = 14 if item["price"] < 150 else 8

            # Liczba zamówień w miesiącu modelowana rozkładem Poissona
            expected_orders = base_demand * season_factor
            orders_in_month = np.random.poisson(lam=expected_orders)

            for _ in range(orders_in_month):
                day = random.randint(1, 25)
                start_hour = random.choice([8, 9, 10, 12, 14])
                start_time = datetime(year, month, day, start_hour, 0)

                if is_service:
                    # usługi ID 10,11,12 od 1 do 5 dni
                    # ID 13-15 od 2 do 14 dni
                    if item["id"] in (10, 11, 12):
                        duration_days = int(np.random.choice(
                            [1, 2, 3, 5],
                            p=[0.65, 0.20, 0.10, 0.05]
                        ))
                    else:
                        duration_days = int(np.random.choice(
                            [2, 3, 5, 7, 10, 14],
                            p=[0.25, 0.25, 0.20, 0.15, 0.10, 0.05]
                        ))

                    end_time = (start_time + timedelta(days=duration_days - 1)).replace(hour=16, minute=0)
                    effective_work_hours = float(duration_days * 8)

                    area_m2 = random.choice([300, 500, 750, 1000, 1500, 2000, 3000, 5000])
                    area_surcharge = max(0, (area_m2 - 500) * 0.45)
                    multi_day_cost = item["price"] + (duration_days - 1) * (item["price"] * 0.60)
                    total_price = round(multi_day_cost + area_surcharge, 2)

                    delivery_type = "COURIER"
                    assigned_employee_id = random.choice([3, 4])  # Pracownicy ds. usług (ID 3 i 4)
                    notes = f"Usługa ({duration_days} dni), powierzchnia: {area_m2} m2"
                else:
                    # Wynajem sprzętu: od 1 do 14 dób
                    duration_days = int(np.random.choice(
                        [1, 2, 3, 4, 5, 7, 10, 14],
                        p=[0.35, 0.28, 0.14, 0.08, 0.05, 0.05, 0.03, 0.02]
                    ))
                    end_time = start_time + timedelta(days=duration_days)
                    effective_work_hours = float(duration_days * 24)

                    delivery_type = np.random.choice(["PICKUP", "COURIER"], p=[0.65, 0.35])
                    delivery_cost = 50.0 if delivery_type == "COURIER" else 0.0

                    total_price = round(duration_days * item["price"] + delivery_cost, 2)

                    assigned_employee_id = 2  # Pracownik sprzętowy
                    notes = f"Wynajem na {duration_days} dni ({delivery_type})"

                overlapping = [b for b in booked if b[2] < end_time and b[3] > start_time]
                if is_service:
                    busy = {b[1] for b in overlapping}
                    free = [e for e in (3, 4) if e not in busy]
                    if not free:
                        continue
                    assigned_employee_id = random.choice(free)
                elif sum(b[0] == item["id"] for b in overlapping) >= quantity[item["id"]]:
                    continue

                # więcej anulowań w marcu, październiku, listopadzie
                cancel_prob = 0.15 if month in (3, 10, 11) else 0.07
                status = np.random.choice(["COMPLETED", "CANCELLED"], p=[1 - cancel_prob, cancel_prob])

                if status == "COMPLETED":
                    booked.append((item["id"], assigned_employee_id if is_service else None, start_time, end_time))

                # przychód dla anulowanych = 0.0
                realized_revenue = total_price if status == "COMPLETED" else 0.0

                lead_time_days = random.randint(1, 14)
                created_at = start_time - timedelta(days=lead_time_days)

                # 75% zamówień od zarejestrowanych, 25% od gości
                if random.random() < 0.75:
                    user_id = random.choice(REGISTERED_CLIENT_IDS)
                    guest_name, guest_email, guest_phone = None, None, None
                else:
                    user_id = None
                    guest_name, guest_email, guest_phone = random.choice(GUEST_NAMES)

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
                    "year": year,
                    "month": month,
                    "period_month": f"{year}-{month:02d}",
                    "day_of_week": start_time.weekday(),
                    "lead_time_days": lead_time_days,
                    "start_time": start_time.strftime("%Y-%m-%d %H:%M:%S"),
                    "end_time": end_time.strftime("%Y-%m-%d %H:%M:%S"),
                    "duration_days": duration_days,
                    "rental_hours": effective_work_hours,
                    "delivery_type": delivery_type,
                    "total_price": total_price,
                    "realized_revenue": realized_revenue,
                    "status": status,
                    "customer_notes": notes,
                    "created_at": created_at.strftime("%Y-%m-%d %H:%M:%S")
                })
                reservation_id += 1

        month += 1
        if month > 12:
            month = 1
            year += 1

    return pd.DataFrame(data)


def save_to_sql(df, output_path="synthetic_reservations.sql"):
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
    df = generate_synthetic_reservations(start_year=2022, start_month=10, months_count=48)

    df.to_csv("synthetic_reservations.csv", index=False, encoding="utf-8")
    save_to_sql(df, "synthetic_reservations.sql")

    print(f"wygenerowano {len(df)} rekordów")
    print("\nliczba rezerwacji w poszczególnych miesiącach:")
    print(df.groupby("month")["id"].count())
    print("\nilość zakończoynch i anulowanych rezerwacji")
    print(df.groupby("status")[["total_price", "realized_revenue"]].agg(["count", "sum"]))
    print("\nśredni czas trwania rezerwacji dla sprzętu (false) i usług (true)")
    print(df.groupby("is_service")["duration_days"].agg(["min", "mean", "max"]))