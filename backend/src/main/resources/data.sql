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
  (1, 1, 'STIHL', 'Kosiarka spalinowa z napędem RM 248', 'Szerokość robocza 51 cm, silnik 4-suwowy 3.2 KM, pojemny kosz 70 l. Idealna do trawników o powierzchni do 2000 m². Centralna, 7-stopniowa regulacja wysokości koszenia.', 90.00, 5, true, '/images/kosiarka.jpg', NOW()),
  (2, 1, 'AL-KO', 'Wertykulator spalinowy Combi Care 38', 'Skutecznie usuwa mech i filc, napowietrza glebę. Wyposażony w wałek z 14 stalowymi nożami, wałek napowietrzający ze sprężynami oraz kosz zbierający 55 l.', 110.00, 4, true, '/images/kosiarka.jpg', NOW()),
  (3, 1, 'Husqvarna', 'Traktorek kosiarka TS 138', 'Szerokość koszenia 97 cm, przekładnia hydrostatyczna sterowana pedałami. Doskonały na rozległe działki powyżej 3000 m².', 280.00, 3, true, '/images/kosiarka.jpg', NOW()),
  (4, 2, 'Honda', 'Glebogryzarka spalinowa FJ 500', 'Mocna glebogryzarka z biegiem wstecznym, szerokość robocza do 80 cm, silnik GX160. Bez trudu spulchnia zbitą i gliniastą glebę pod nowy trawnik.', 140.00, 5, true, '/images/kosiarka.jpg', NOW()),
  (5, 2, 'Wacker Neuson', 'Zagęszczarka gruntu 90 kg VP 1550', 'Płyta wibracyjna do utwardzania podjazdów, ścieżek ogrodowych i układania kostki brukowej. W zestawie dedykowana mata gumowa ochronna.', 120.00, 4, true, '/images/kosiarka.jpg', NOW()),
  (6, 3, 'STIHL', 'Pilarka łańcuchowa MS 261', 'Profesjonalna pilarka spalinowa o mocy 4.1 KM. Długość prowadnicy 40 cm. Niezastąpiona do przygotowania drewna opałowego i ścinki drzew.', 85.00, 6, true, '/images/kosiarka.jpg', NOW()),
  (7, 3, 'STIHL', 'Nożyce spalinowe do żywopłotu HS 45', 'Dwustronna listwa tnąca 60 cm. Precyzyjne cięcie i formowanie krzewów ozdobnych oraz gęstych żywopłotów.', 75.00, 5, true, '/images/kosiarka.jpg', NOW()),
  (8, 4, 'Kärcher', 'Myjka ciśnieniowa K7 Professional', 'Ciśnienie 180 bar, wąż wysokociśnieniowy 10 m, bęben na wąż oraz przystawka T-Racer do bezrozbryzgowego mycia kostki brukowej i tarasów.', 95.00, 5, true, '/images/kosiarka.jpg', NOW()),
  (9, 4, 'Lumag', 'Rębak do gałęzi spalinowy RAMBO HC15', 'Rozdrabniacz spalinowy rębający gałęzie o średnicy do 100 mm. Uzyskane zrębki idealnie nadają się do ściółkowania rabat ogrodowych.', 160.00, 3, true, '/images/kosiarka.jpg', NOW()),
  (10, 10, NULL, 'Usługa: Kompleksowe koszenie trawnika', 'Koszenie kosiarką z koszem lub traktorkiem, docinanie krawędzi podkaszarką oraz wywóz skoszonej biomasy. Cena obejmuje roboczodzień ekipy (do 500 m²).', 350.00, 4, true, '/images/kosiarka.jpg', NOW()),
  (11, 10, NULL, 'Usługa: Wertykulacja i aeracja trawnika', 'Nacinanie darni na krzyż, wygrabienie filcu, napowietrzanie rurkowe, piaskowanie oraz dosiew nasion regeneracyjnych trawy z nawożeniem.', 420.00, 3, true, '/images/kosiarka.jpg', NOW()),
  (12, 11, NULL, 'Usługa: Cięcie żywopłotów i formowanie krzewów', 'Precyzyjne przycinanie żywopłotów liściastych i iglastych na zadaną wysokość wraz z uprzątnięciem i rozdrobnieniem gałęzi.', 300.00, 3, true, '/images/kosiarka.jpg', NOW()),
  (13, 11, NULL, 'Usługa: Wycinka i cięcie pielęgnacyjne drzew', 'Wycinka sekcyjna metodą alpinistyczną lub z podnośnika koszowego, usuwanie posuszu i gałęzi kolidujących z budynkami.', 600.00, 3, true, '/images/kosiarka.jpg', NOW()),
  (14, 12, NULL, 'Usługa: Zakładanie trawnika z siewu / rolki', 'Glebogryzowanie gruntu, usunięcie kamieni i chwastów, niwelacja terenu łatą, montaż siatki przeciw kretom i wysiew nasion.', 800.00, 3, true, '/images/kosiarka.jpg', NOW()),
  (15, 13, NULL, 'Usługa: Karczowanie i czyszczenie działki', 'Usuwanie samosiejek, gęstych zarośli, frezowanie pni po wycince oraz mulczowanie terenu kosiarką bijakową.', 950.00, 3, true, '/images/kosiarka.jpg', NOW())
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