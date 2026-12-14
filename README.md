# System rezerwacji usług i sprzętu ogrodniczego z modułem analizy wykorzystania zasobów

Projekt i implementacja internetowego systemu rezerwacji usług i sprzętu ogrodniczego z modułem analizy wykorzystania zasobów (pl).
Design and implementation of a web-based system for reservation and management of gardening services and equipment with a resource utilization analysis module (en).

## Uruchomienie aplikacji (Docker)

```bash
docker compose -f docker/docker-compose.yml up -d --build
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:8080`
- PostgreSQL: `localhost:5432` (`ogrod_db`)

## Moduł ML i dane syntetyczne (`ml/`)

- `synthetic_data.py` — generuje syntetyczne rezerwacje (`synthetic_reservations.csv`, `synthetic_reservations.sql`).
- `analize_demand.ipynb` — notatnik z analizą sezonowości i porównaniem prostych modeli regresji.
- `forecast.py` — wylicza statystyki historyczne oraz prognozę na 12 miesięcy i zapisuje je do bazy (albo do plików SQL z flagą `--export-sql`).

```bash
cd ml
python synthetic_data.py
python forecast.py --export-sql
```
