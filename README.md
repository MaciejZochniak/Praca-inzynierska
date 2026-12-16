# GardenBooking 
## instrukcja uruchomienia

## 1. Do pobrania
- **Docker Desktop** — wymagany do uruchomienia całej aplikacji
- **Git** — do pobrania repozytorium


Javy, Springa, Pythona, Node.js ani PostgreSQL nie trzeba instalować ręcznie — instalują się automatycznie w kontenerach:
- PostgreSQL (`postgres:16-alpine`) w kontenerze `db` (`docker/docker-compose.yml`).
- Java (JDK 21), Spring Boot (Maven), Python 3 + biblioteki ML (`pandas`, `numpy`, `scikit-learn`, `psycopg2-binary`) w kontenerze `backend` (`backend/Dockerfile`).
- Node.js, React i Vite (`npm install`) w kontenerze `frontend` (`frontend/Dockerfile`).

## 2. Pobranie projektu
W terminalu wykonaj:

```bash
git clone https://github.com/MaciejZochniak/Praca-inzynierska.git
cd Praca-inzynierska
```

## 3. Uruchomienie całej aplikacji
W terminalu w folderze projektu (`Praca-inzynierska`) przejdź do folderu (`docker`) i uruchom aplikację:

```bash
cd docker
docker compose up --build
```

(Można użyć `docker compose up -d --build`, żeby kontenery działały w tle)

Usługi:
- Strona (Frontend): `http://localhost:5173`
- Backend API: `http://localhost:8080`:
  - Lista całego sprzętu i usług: `http://localhost:8080/api/items`
  - Szczegóły konkretnej oferty (np. id `1`): `http://localhost:8080/api/items/1`
  - Lista kategorii oferty: `http://localhost:8080/api/items/categories`
  - Zajęte terminy danej oferty (np. id `1`): `http://localhost:8080/api/reservations/item/1`
- Baza PostgreSQL: `localhost:5432` (baza `ogrod_db`, user `postgres`, hasło `password`)

## 4. Zatrzymanie aplikacji
W folderze `docker` uruchom:

```bash
docker compose down
```

lub żeby zatrzymać aplikację i usunąć dane z bazy:

```bash
docker compose down -v
```
