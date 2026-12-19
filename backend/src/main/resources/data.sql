INSERT INTO categories (id, name, description, created_at)
VALUES 
  (1, 'Kosiarki i aeratory', 'Maszyny do regularnej pielęgnacji i napowietrzania trawnika', NOW()),
  (2, 'Glebogryzarki i zagęszczarki', 'Ciężki sprzęt do rekultywacji gruntu, spulchniania i prac ziemnych', NOW()),
  (3, 'Pilarki i nożyce', 'Urządzenia do formowania żywopłotów, cięcia gałęzi i wycinki drzew', NOW()),
  (4, 'Narzędzia ogrodowe i myjki', 'Myjki ciśnieniowe, dmuchawy do liści, opryskiwacze i rozdrabniacze', NOW()),
  (10, 'Koszenie i wertykulacja', 'Kompleksowe usługi koszenia trawników i działek oraz regeneracji darni', NOW()),
  (11, 'Cięcie i pielęgnacja drzew/krzewów', 'Profesjonalne formowanie koron, żywopłotów i wycinka arborystyczna', NOW()),
  (12, 'Przygotowanie terenu i siew', 'Glebogryzowanie, niwelacja terenu i profesjonalne zakładanie trawników', NOW()),
  (13, 'Karczowanie i porządkowanie działki', 'Czyszczenie zaniedbanych parceli, usuwanie pni i wywóz biomasy', NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO items (id, category_id, brand, name, description, price, quantity, is_available, image_url, created_at)
VALUES 
  (1, 1, NULL, 'Kosiarka spalinowa z napędem', 'Uniwersalna kosiarka spalinowa z napędem i koszem na trawę, przeznaczona do regularnego koszenia trawników przydomowych średniej i dużej wielkości. Wyposażona w wielostopniową regulację wysokości koszenia.', 100.00, 5, true, '/images/kosiarka.jpg', NOW()),
  (2, 1, NULL, 'Wertykulator spalinowy', 'Maszyna spalinowa do usuwania mchu, filcu i resztek roślinnych oraz napowietrzania darni. Sprawdzi się przy wiosennej i jesiennej regeneracji trawnika.', 130.00, 4, true, '/images/wertykulator.jpg', NOW()),
  (3, 1, NULL, 'Traktorek kosiarka', 'Wydajny traktorek ogrodowy przeznaczony do szybkiego koszenia dużych trawników, ogrodów oraz rozległych działek. Wygodne sterowanie i regulowana wysokość cięcia.', 300.00, 3, true, '/images/traktorek.jpg', NOW()),
  (4, 2, NULL, 'Glebogryzarka spalinowa', 'Mocna maszyna spalinowa do spulchniania i przygotowania zbitej gleby pod nowy trawnik, rabaty lub ogródek warzywny. Sprawdza się także na większych powierzchniach.', 180.00, 5, true, '/images/glebogryzarka.jpg', NOW()),
  (5, 2, NULL, 'Zagęszczarka gruntu', 'Spalinowa płyta wibracyjna do zagęszczania gruntu, podsypki i kruszywa pod podjazdy, ścieżki ogrodowe oraz kostkę brukową.', 160.00, 4, true, '/images/zageszczarka_gruntu.jpg', NOW()),
  (6, 3, NULL, 'Pilarka łańcuchowa spalinowa', 'Wszechstronna pilarka spalinowa do cięcia drewna opałowego, gałęzi oraz prac przy wycince i pielęgnacji drzew.', 90.00, 6, true, '/images/pilarka.jpg', NOW()),
  (7, 3, NULL, 'Nożyce akumulatorowe do żywopłotu', 'Lekkie nożyce akumulatorowe do precyzyjnego przycinania i formowania żywopłotów oraz krzewów ozdobnych. Cicha praca i wygoda manewrowania bez plączącego się kabla.', 60.00, 5, true, '/images/nozyce_elektryczne.jpg', NOW()),
  (8, 4, NULL, 'Myjka ciśnieniowa', 'Elektryczna myjka wysokociśnieniowa na kółkach do czyszczenia tarasów, kostki brukowej, elewacji, ogrodzeń oraz sprzętów ogrodowych.', 80.00, 5, true, '/images/myjka_cisnieniowa.jpg', NOW()),
  (9, 4, NULL, 'Rozdrabniacz (rębak) do gałęzi', 'Elektryczny rozdrabniacz do gałęzi i odpadów drzewnych po przycinaniu krzewów oraz żywopłotów. Ułatwia porządkowanie ogrodu i przygotowanie zrębków do ściółkowania.', 85.00, 3, true, '/images/rebak_do_galezi.jpg', NOW()),
  (10, 10, NULL, 'Usługa: Kompleksowe koszenie trawnika', 'Koszenie trawników i większych terenów zielonych wraz z docinaniem krawędzi oraz zebraniem skoszonej trawy. Cena bazowa ustalana jest indywidualnie po konsultacji w zależności od powierzchni i ukształtowania terenu.', 250.00, 4, true, '/images/usluga_koszenie.jpg', NOW()),
  (11, 10, NULL, 'Usługa: Wertykulacja i aeracja trawnika', 'Zabiegi regeneracyjne darni polegające na nacięciu i napowietrzeniu trawnika oraz usunięciu mchu i filcu. Możliwość rozszerzenia o dosiew nasion i nawożenie po konsultacji.', 350.00, 3, true, '/images/usluga_wertylukacja.jpg', NOW()),
  (12, 11, NULL, 'Usługa: Cięcie żywopłotów i formowanie krzewów', 'Przycinanie i formowanie żywopłotów liściastych oraz iglastych, a także krzewów ozdobnych, wraz z uprzątnięciem ściętych gałęzi. Zakres prac i wycena ustalane są indywidualnie.', 250.00, 3, true, '/images/usluga_przycinanie_zywoplotu.jpg', NOW()),
  (13, 11, NULL, 'Usługa: Wycinka i cięcie pielęgnacyjne drzew', 'Bezpieczne przycinanie koron, usuwanie suchych lub kolidujących gałęzi oraz wycinka drzew. Ostateczna wycena zależy od wysokości drzew, warunków terenowych i sposobu realizacji.', 700.00, 3, true, '/images/usluga_drzewo.jpg', NOW()),
  (14, 12, NULL, 'Usługa: Zakładanie trawnika z siewu / rolki', 'Kompleksowe przygotowanie podłoża pod trawnik (spulchnienie, oczyszczenie i wyrównanie terenu) oraz wysiew nasion lub ułożenie trawy z rolki. Dokładny koszt zależy od metrażu i wybranej metody.', 1200.00, 3, true, '/images/usluga_grass_roll.jpg', NOW()),
  (15, 13, NULL, 'Usługa: Karczowanie i czyszczenie działki', 'Oczyszczanie zaniedbanych i zarośniętych działek z krzewów, samosiejek oraz pozostałości roślinnych, a także wstępne przygotowanie terenu pod dalsze prace. Cena ustalana po oględzinach lub konsultacji.', 1500.00, 3, true, '/images/usluga_czyszczenie.jpg', NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, email, password_hash, first_name, last_name, phone_number, role, created_at)
VALUES
  -- admin
  (1, 'admin@gardenbooking.pl', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Rafał', 'Administrator', '500100100', 'ADMIN', NOW()),

  -- pracownicy
  (2, 'pracownik.sprzet@gardenbooking.pl', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Karolina', 'Sprzętowa', '500200201', 'EMPLOYEE', NOW()),
  (3, 'pracownik.uslugi1@gardenbooking.pl', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Michał', 'Ogrodnik', '500200202', 'EMPLOYEE', NOW()),
  (4, 'pracownik.uslugi2@gardenbooking.pl', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Piotr', 'Zieleń', '500200203', 'EMPLOYEE', NOW()),
  (35, 'pracownik.uslugi3@gardenbooking.pl', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Tomasz', 'Kowalczyk', '500200204', 'EMPLOYEE', NOW()),
  (36, 'pracownik.uslugi4@gardenbooking.pl', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Kamil', 'Wiśniewski', '500200205', 'EMPLOYEE', NOW()),
  (37, 'pracownik.uslugi5@gardenbooking.pl', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Łukasz', 'Zieliński', '500200206', 'EMPLOYEE', NOW()),
  (38, 'pracownik.uslugi6@gardenbooking.pl', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Mateusz', 'Nowak', '500200207', 'EMPLOYEE', NOW()),
  (39, 'pracownik.uslugi7@gardenbooking.pl', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Paweł', 'Grabowski', '500200208', 'EMPLOYEE', NOW()),
  (40, 'pracownik.uslugi8@gardenbooking.pl', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Adam', 'Mazur', '500200209', 'EMPLOYEE', NOW()),
  (41, 'pracownik.sprzet2@gardenbooking.pl', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Anna', 'Magazynier', '500200210', 'EMPLOYEE', NOW()),

  -- klient testowy dla admina
  (5, 'klient.testowy@gardenbooking.pl', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Jan', 'Kowalski', '600700800', 'CLIENT', NOW()),

  -- klienci
  (6, 'anna.nowak@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Anna', 'Nowak', '501100201', 'CLIENT', NOW()),
  (7, 'marek.wisniewski@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Marek', 'Wiśniewski', '501100202', 'CLIENT', NOW()),
  (8, 'ewa.kaminska@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Ewa', 'Kamińska', '501100203', 'CLIENT', NOW()),
  (9, 'pawel.lewandowski@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Paweł', 'Lewandowski', '501100204', 'CLIENT', NOW()),
  (10, 'agnieszka.wojcik@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Agnieszka', 'Wójcik', '501100205', 'CLIENT', NOW()),
  (11, 'krzysztof.zielinski@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Krzysztof', 'Zieliński', '501100206', 'CLIENT', NOW()),
  (12, 'katarzyna.szymanska@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Katarzyna', 'Szymańska', '501100207', 'CLIENT', NOW()),
  (13, 'tomasz.wozniak@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Tomasz', 'Woźniak', '501100208', 'CLIENT', NOW()),
  (14, 'magdalena.dabrowska@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Magdalena', 'Dąbrowska', '501100209', 'CLIENT', NOW()),
  (15, 'lukasz.kozlowski@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Łukasz', 'Kozłowski', '501100210', 'CLIENT', NOW()),
  (16, 'natalia.jankowska@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Natalia', 'Jankowska', '501100211', 'CLIENT', NOW()),
  (17, 'grzegorz.mazur@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Grzegorz', 'Mazur', '501100212', 'CLIENT', NOW()),
  (18, 'joanna.krawczyk@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Joanna', 'Krawczyk', '501100213', 'CLIENT', NOW()),
  (19, 'marcin.piotrowski@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Marcin', 'Piotrowski', '501100214', 'CLIENT', NOW()),
  (20, 'monika.grabowska@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Monika', 'Grabowska', '501100215', 'CLIENT', NOW()),
  (21, 'adam.nowakowski@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Adam', 'Nowakowski', '501100216', 'CLIENT', NOW()),
  (22, 'aleksandra.pawlak@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Aleksandra', 'Pawlak', '501100217', 'CLIENT', NOW()),
  (23, 'jakub.michalski@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Jakub', 'Michalski', '501100218', 'CLIENT', NOW()),
  (24, 'karolina.zajac@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Karolina', 'Zając', '501100219', 'CLIENT', NOW()),
  (25, 'mateusz.krol@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Mateusz', 'Król', '501100220', 'CLIENT', NOW()),
  (26, 'paulina.wieczorek@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Paulina', 'Wieczorek', '501100221', 'CLIENT', NOW()),
  (27, 'dawid.jablonski@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Dawid', 'Jabłoński', '501100222', 'CLIENT', NOW()),
  (28, 'marta.wrobel@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Marta', 'Wróbel', '501100223', 'CLIENT', NOW()),
  (29, 'sebastian.majewski@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Sebastian', 'Majewski', '501100224', 'CLIENT', NOW()),
  (30, 'sylwia.olszewska@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Sylwia', 'Olszewska', '501100225', 'CLIENT', NOW()),
  (31, 'robert.stepien@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Robert', 'Stępień', '501100226', 'CLIENT', NOW()),
  (32, 'weronika.malinowska@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Weronika', 'Malinowska', '501100227', 'CLIENT', NOW()),
  (33, 'artur.jaworski@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Artur', 'Jaworski', '501100228', 'CLIENT', NOW()),
  (34, 'justyna.adamczyk@example.com', '$2a$10$MBW1DPMDVaGY4AV7Cj3G0O0JVDlVHQR27f..g3vEAln.SIvD6igBu', 'Justyna', 'Adamczyk', '501100229', 'CLIENT', NOW())
ON CONFLICT (id) DO NOTHING;

-- rejestracje od dostępnego ID
SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1) + 1, false);

INSERT INTO reservations (id, user_id, assigned_employee_id, item_id, start_time, end_time, total_price, status, created_at)
VALUES 
  (101, 5, 2, 1, '2026-10-01 09:00:00', '2026-10-03 18:00:00', 180.00, 'COMPLETED', '2026-09-28 14:00:00'),
  (102, 5, 3, 10, '2026-10-12 08:00:00', '2026-10-12 16:00:00', 350.00, 'COMPLETED', '2026-10-08 11:30:00'),
  (103, 5, 2, 4, '2026-10-20 10:00:00', '2026-10-22 18:00:00', 280.00, 'CANCELLED', '2026-10-18 16:15:00'),
  (104, 5, 2, 5, '2026-11-20 09:00:00', '2026-11-23 17:00:00', 360.00, 'CONFIRMED', NOW()),
  (105, 5, 3, 12, '2026-11-28 08:00:00', '2026-11-28 16:00:00', 300.00, 'PENDING', NOW()),
  (106, 5, 2, 1, '2026-11-14 08:00:00', '2026-11-17 18:00:00', 270.00, 'CONFIRMED', NOW()),
  (107, 5, 2, 1, '2026-11-15 08:00:00', '2026-11-16 18:00:00', 180.00, 'CONFIRMED', NOW()),
  (108, 5, 2, 2, '2026-11-18 09:00:00', '2026-11-21 18:00:00', 330.00, 'CONFIRMED', NOW()),
  (109, 5, 3, 10, '2026-11-19 08:00:00', '2026-11-20 16:00:00', 700.00, 'CONFIRMED', NOW()),
  (110, 5, 4, 10, '2026-11-19 08:00:00', '2026-11-20 16:00:00', 700.00, 'PENDING', NOW())
ON CONFLICT (id) DO NOTHING;

-- Nowe rekordy startują co najmniej od ID 50 / 200 i nigdy nie cofają się przy restarcie
SELECT setval(pg_get_serial_sequence('categories', 'id'), GREATEST(COALESCE((SELECT MAX(id) FROM categories), 0) + 1, 50), false);
SELECT setval(pg_get_serial_sequence('items', 'id'), GREATEST(COALESCE((SELECT MAX(id) FROM items), 0) + 1, 50), false);
SELECT setval(pg_get_serial_sequence('users', 'id'), GREATEST(COALESCE((SELECT MAX(id) FROM users), 0) + 1, 50), false);
SELECT setval(pg_get_serial_sequence('reservations', 'id'), GREATEST(COALESCE((SELECT MAX(id) FROM reservations), 0) + 1, 200), false);