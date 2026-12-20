/*
 * CampusPool — Student Carpool / Ride Share Board (C Reference Implementation)
 * ---------------------------------------------------------------------------
 * Implements all 10 functional requirements using:
 *   - Structures and fixed-size arrays
 *   - Functions and pointers
 *   - Safe string handling
 *   - Binary/text file handling for permanent persistence
 *   - Conditional statements and loops
 *
 * Compile:
 *   gcc -Wall -Wextra -std=c11 c-core/carpool.c -o c-core/carpool
 * Run:
 *   ./c-core/carpool
 */

#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_STUDENTS 200
#define MAX_RIDES    300
#define MAX_BOOKINGS 500

#define STUDENTS_FILE "students.dat"
#define RIDES_FILE    "rides.dat"
#define BOOKINGS_FILE "bookings.dat"

typedef struct {
    char userId[20];
    char name[64];
    char studentId[32];
    char college[80];
    char phone[24];
    char neighbourhood[48];
    int verified;
} Student;

typedef struct {
    char rideId[20];
    char driverUserId[20];
    char origin[48];
    char destination[64];
    char date[16];      /* YYYY-MM-DD */
    char time[8];       /* HH:MM */
    int totalSeats;
    int availableSeats;
    double costPerPassenger;
    int active;         /* 1 = active, 0 = cancelled */
} Ride;

typedef struct {
    char bookingId[24];
    char rideId[20];
    char passengerUserId[20];
    char driverUserId[20];
    int seatsRequested;
    double totalCost;
    char status[16];    /* pending, accepted, rejected, cancelled */
} Booking;

typedef struct {
    Student students[MAX_STUDENTS];
    int studentCount;
    Ride rides[MAX_RIDES];
    int rideCount;
    Booking bookings[MAX_BOOKINGS];
    int bookingCount;
    char currentUserId[20];
} CarpoolDB;

/* ---------- Utility & String Helpers ---------- */

static void trimNewline(char *s) {
    size_t len = strlen(s);
    while (len > 0 && (s[len - 1] == '\n' || s[len - 1] == '\r')) {
        s[--len] = '\0';
    }
}

static void readLine(const char *prompt, char *buf, size_t size) {
    printf("%s", prompt);
    if (fgets(buf, (int)size, stdin) != NULL) {
        trimNewline(buf);
    } else {
        buf[0] = '\0';
    }
}

static void toLowerCopy(const char *src, char *dst, size_t size) {
    size_t i;
    for (i = 0; src[i] != '\0' && i + 1 < size; i++) {
        dst[i] = (char)tolower((unsigned char)src[i]);
    }
    dst[i] = '\0';
}

static int equalsIgnoreCase(const char *a, const char *b) {
    char la[128], lb[128];
    toLowerCopy(a, la, sizeof(la));
    toLowerCopy(b, lb, sizeof(lb));
    return strcmp(la, lb) == 0;
}

static int containsIgnoreCase(const char *haystack, const char *needle) {
    if (needle[0] == '\0') return 1;
    char lh[128], ln[128];
    toLowerCopy(haystack, lh, sizeof(lh));
    toLowerCopy(needle, ln, sizeof(ln));
    return strstr(lh, ln) != NULL;
}

static int timeToMinutes(const char *hhmm) {
    int hh = 0, mm = 0;
    if (sscanf(hhmm, "%d:%d", &hh, &mm) != 2) return -1;
    return hh * 60 + mm;
}

/* ---------- Neighbourhood Zone Helper for Automatic Matching ---------- */

static int getZoneId(const char *place) {
    if (containsIgnoreCase(place, "Indiranagar") ||
        containsIgnoreCase(place, "Domlur") ||
        containsIgnoreCase(place, "Bellandur") ||
        containsIgnoreCase(place, "Marathahalli")) return 1;
    if (containsIgnoreCase(place, "Koramangala") ||
        containsIgnoreCase(place, "HSR") ||
        containsIgnoreCase(place, "BTM")) return 2;
    if (containsIgnoreCase(place, "Jayanagar") ||
        containsIgnoreCase(place, "JP Nagar") ||
        containsIgnoreCase(place, "Banashankari")) return 3;
    if (containsIgnoreCase(place, "Malleshwaram") ||
        containsIgnoreCase(place, "Rajajinagar") ||
        containsIgnoreCase(place, "Yeshwanthpur") ||
        containsIgnoreCase(place, "Hebbal")) return 4;
    if (containsIgnoreCase(place, "Campus") ||
        containsIgnoreCase(place, "Engineering") ||
        containsIgnoreCase(place, "Library") ||
        containsIgnoreCase(place, "Hostel")) return 5;
    return 0;
}

/* ---------- Persistence (File Handling) ---------- */

static void loadDB(CarpoolDB *db) {
    memset(db, 0, sizeof(*db));

    FILE *fs = fopen(STUDENTS_FILE, "rb");
    if (fs) {
        fread(&db->studentCount, sizeof(int), 1, fs);
        if (db->studentCount > 0 && db->studentCount <= MAX_STUDENTS) {
            fread(db->students, sizeof(Student), (size_t)db->studentCount, fs);
        } else {
            db->studentCount = 0;
        }
        fclose(fs);
    }

    FILE *fr = fopen(RIDES_FILE, "rb");
    if (fr) {
        fread(&db->rideCount, sizeof(int), 1, fr);
        if (db->rideCount > 0 && db->rideCount <= MAX_RIDES) {
            fread(db->rides, sizeof(Ride), (size_t)db->rideCount, fr);
        } else {
            db->rideCount = 0;
        }
        fclose(fr);
    }

    FILE *fb = fopen(BOOKINGS_FILE, "rb");
    if (fb) {
        fread(&db->bookingCount, sizeof(int), 1, fb);
        if (db->bookingCount > 0 && db->bookingCount <= MAX_BOOKINGS) {
            fread(db->bookings, sizeof(Booking), (size_t)db->bookingCount, fb);
        } else {
            db->bookingCount = 0;
        }
        fclose(fb);
    }
}

static void saveDB(const CarpoolDB *db) {
    FILE *fs = fopen(STUDENTS_FILE, "wb");
    if (fs) {
        fwrite(&db->studentCount, sizeof(int), 1, fs);
        fwrite(db->students, sizeof(Student), (size_t)db->studentCount, fs);
        fclose(fs);
    }

    FILE *fr = fopen(RIDES_FILE, "wb");
    if (fr) {
        fwrite(&db->rideCount, sizeof(int), 1, fr);
        fwrite(db->rides, sizeof(Ride), (size_t)db->rideCount, fr);
        fclose(fr);
    }

    FILE *fb = fopen(BOOKINGS_FILE, "wb");
    if (fb) {
        fwrite(&db->bookingCount, sizeof(int), 1, fb);
        fwrite(db->bookings, sizeof(Booking), (size_t)db->bookingCount, fb);
        fclose(fb);
    }
}

/* ---------- Pointer-Based Lookups ---------- */

static Student *findStudentByUserId(CarpoolDB *db, const char *userId) {
    for (int i = 0; i < db->studentCount; i++) {
        if (equalsIgnoreCase(db->students[i].userId, userId)) {
            return &db->students[i];
        }
    }
    return NULL;
}

static Ride *findRideById(CarpoolDB *db, const char *rideId) {
    for (int i = 0; i < db->rideCount; i++) {
        if (equalsIgnoreCase(db->rides[i].rideId, rideId)) {
            return &db->rides[i];
        }
    }
    return NULL;
}

static Booking *findBookingById(CarpoolDB *db, const char *bookingId) {
    for (int i = 0; i < db->bookingCount; i++) {
        if (equalsIgnoreCase(db->bookings[i].bookingId, bookingId)) {
            return &db->bookings[i];
        }
    }
    return NULL;
}

/* ---------- Core Features ---------- */

static void registerStudent(CarpoolDB *db) {
    if (db->studentCount >= MAX_STUDENTS) {
        printf("Error: Student registry is full.\n");
        return;
    }

    Student *s = &db->students[db->studentCount];
    printf("\n--- Student Registration ---\n");
    readLine("Full Name: ", s->name, sizeof(s->name));
    readLine("College Student ID: ", s->studentId, sizeof(s->studentId));
    readLine("College Name: ", s->college, sizeof(s->college));
    readLine("Phone Number: ", s->phone, sizeof(s->phone));
    readLine("Neighbourhood: ", s->neighbourhood, sizeof(s->neighbourhood));

    if (strlen(s->name) < 2 || strlen(s->studentId) < 4 || strlen(s->college) < 3) {
        printf("Invalid student details. Registration cancelled.\n");
        return;
    }

    for (int i = 0; i < db->studentCount; i++) {
        if (equalsIgnoreCase(db->students[i].studentId, s->studentId)) {
            printf("Error: Student ID already registered (User ID: %s).\n", db->students[i].userId);
            return;
        }
    }

    snprintf(s->userId, sizeof(s->userId), "STU-%d", 1001 + db->studentCount);
    s->verified = 1;
    db->studentCount++;
    saveDB(db);

    printf("Registration successful! Your unique User ID is: %s\n", s->userId);
    printf("Status: Verified Student (%s)\n", s->college);
}

static int loginStudent(CarpoolDB *db) {
    char uid[20];
    readLine("\nEnter your unique User ID (e.g., STU-1001): ", uid, sizeof(uid));
    Student *s = findStudentByUserId(db, uid);
    if (!s || !s->verified) {
        printf("Access denied: User ID not found or student not verified.\n");
        return 0;
    }
    strncpy(db->currentUserId, s->userId, sizeof(db->currentUserId) - 1);
    printf("Welcome, %s (%s | %s)!\n", s->name, s->studentId, s->neighbourhood);
    return 1;
}

static void postRide(CarpoolDB *db) {
    if (db->rideCount >= MAX_RIDES) {
        printf("Error: Ride board is full.\n");
        return;
    }

    Ride *r = &db->rides[db->rideCount];
    char buf[32];

    printf("\n--- Post a New Ride ---\n");
    readLine("Starting Neighbourhood: ", r->origin, sizeof(r->origin));
    readLine("Destination: ", r->destination, sizeof(r->destination));
    readLine("Departure Date (YYYY-MM-DD): ", r->date, sizeof(r->date));
    readLine("Departure Time (HH:MM): ", r->time, sizeof(r->time));
    readLine("Available Seats (1-7): ", buf, sizeof(buf));
    r->totalSeats = atoi(buf);
    if (r->totalSeats < 1 || r->totalSeats > 7) {
        printf("Invalid seat count. Must be 1-7.\n");
        return;
    }
    r->availableSeats = r->totalSeats;

    readLine("Cost per Passenger (INR): ", buf, sizeof(buf));
    r->costPerPassenger = atof(buf);
    if (r->costPerPassenger < 0) r->costPerPassenger = 0;

    strncpy(r->driverUserId, db->currentUserId, sizeof(r->driverUserId) - 1);
    snprintf(r->rideId, sizeof(r->rideId), "RID-%d", 2001 + db->rideCount);
    r->active = 1;
    db->rideCount++;
    saveDB(db);

    printf("Ride %s posted! Cost/passenger: INR %.2f\n", r->rideId, r->costPerPassenger);
}

static int scoreRideMatch(const Ride *r, const char *origin, const char *dest,
                          const char *date, const char *time) {
    int score = 0;
    if (date[0] != '\0' && strcmp(r->date, date) != 0) return 0;

    if (origin[0] != '\0') {
        if (equalsIgnoreCase(r->origin, origin)) score += 40;
        else if (getZoneId(r->origin) != 0 && getZoneId(r->origin) == getZoneId(origin)) score += 28;
        else if (containsIgnoreCase(r->origin, origin)) score += 32;
    } else {
        score += 20;
    }

    if (dest[0] != '\0') {
        if (equalsIgnoreCase(r->destination, dest)) score += 40;
        else if (getZoneId(r->destination) != 0 && getZoneId(r->destination) == getZoneId(dest)) score += 28;
        else if (containsIgnoreCase(r->destination, dest)) score += 32;
    } else {
        score += 20;
    }

    if (time[0] != '\0') {
        int mReq = timeToMinutes(time);
        int mRide = timeToMinutes(r->time);
        if (mReq >= 0 && mRide >= 0) {
            int diff = abs(mReq - mRide);
            if (diff <= 15) score += 20;
            else if (diff <= 30) score += 16;
            else if (diff <= 60) score += 12;
            else if (diff <= 120) score += 7;
        }
    } else {
        score += 10;
    }

    return score;
}

static void searchAndMatchRides(CarpoolDB *db) {
    char origin[48], dest[64], date[16], time[8];
    printf("\n--- Search & Automatic Ride Matching ---\n");
    readLine("Starting Neighbourhood (blank = any): ", origin, sizeof(origin));
    readLine("Destination (blank = any): ", dest, sizeof(dest));
    readLine("Travel Date YYYY-MM-DD (blank = any): ", date, sizeof(date));
    readLine("Preferred Time HH:MM (blank = any): ", time, sizeof(time));

    int found = 0;
    for (int i = 0; i < db->rideCount; i++) {
        Ride *r = &db->rides[i];
        if (!r->active || r->availableSeats <= 0) continue;

        int score = scoreRideMatch(r, origin, dest, date, time);
        if (score >= 45) {
            found++;
            printf("[%s] %s -> %s | %s %s | Seats: %d/%d | INR %.2f/pax | Match: %d%%\n",
                   r->rideId, r->origin, r->destination, r->date, r->time,
                   r->availableSeats, r->totalSeats, r->costPerPassenger, score);
        }
    }

    if (found == 0) {
        printf("No matching available rides found.\n");
    }
}

static void requestSeat(CarpoolDB *db) {
    char rideId[20], buf[16];
    readLine("\nEnter Ride ID to book: ", rideId, sizeof(rideId));
    Ride *r = findRideById(db, rideId);
    if (!r || !r->active) {
        printf("Ride not found or inactive.\n");
        return;
    }
    if (equalsIgnoreCase(r->driverUserId, db->currentUserId)) {
        printf("You cannot book your own ride.\n");
        return;
    }

    readLine("Seats needed: ", buf, sizeof(buf));
    int seats = atoi(buf);
    if (seats < 1 || seats > r->availableSeats) {
        printf("Invalid seat request. Only %d seat(s) available.\n", r->availableSeats);
        return;
    }
    if (db->bookingCount >= MAX_BOOKINGS) {
        printf("Booking registry is full.\n");
        return;
    }

    Booking *b = &db->bookings[db->bookingCount];
    snprintf(b->bookingId, sizeof(b->bookingId), "BKG-2026-%04d", 1 + db->bookingCount);
    strncpy(b->rideId, r->rideId, sizeof(b->rideId) - 1);
    strncpy(b->passengerUserId, db->currentUserId, sizeof(b->passengerUserId) - 1);
    strncpy(b->driverUserId, r->driverUserId, sizeof(b->driverUserId) - 1);
    b->seatsRequested = seats;
    b->totalCost = seats * r->costPerPassenger;
    strncpy(b->status, "pending", sizeof(b->status) - 1);

    db->bookingCount++;
    saveDB(db);
    printf("Booking request %s created! Estimated cost: INR %.2f\n", b->bookingId, b->totalCost);
}

static void manageMyRidesAndRequests(CarpoolDB *db) {
    printf("\n--- My Posted Rides ---\n");
    int count = 0;
    for (int i = 0; i < db->rideCount; i++) {
        Ride *r = &db->rides[i];
        if (!equalsIgnoreCase(r->driverUserId, db->currentUserId)) continue;
        count++;
        printf("[%s] (%s) %s -> %s | %s %s | Seats: %d/%d | INR %.2f\n",
               r->rideId, r->active ? "ACTIVE" : "CANCELLED", r->origin, r->destination,
               r->date, r->time, r->availableSeats, r->totalSeats, r->costPerPassenger);

        for (int j = 0; j < db->bookingCount; j++) {
            Booking *b = &db->bookings[j];
            if (equalsIgnoreCase(b->rideId, r->rideId)) {
                printf("   -> %s | Passenger: %s | Seats: %d | INR %.2f | Status: %s\n",
                       b->bookingId, b->passengerUserId, b->seatsRequested, b->totalCost, b->status);
            }
        }
    }
    if (count == 0) {
        printf("You have not posted any rides yet.\n");
        return;
    }

    char choice[16], idBuf[24];
    printf("\nActions: [1] Accept/Reject Booking  [2] Cancel Ride  [0] Back\n");
    readLine("Select: ", choice, sizeof(choice));

    if (strcmp(choice, "1") == 0) {
        readLine("Enter Booking ID: ", idBuf, sizeof(idBuf));
        Booking *b = findBookingById(db, idBuf);
        if (!b || !equalsIgnoreCase(b->driverUserId, db->currentUserId) ||
            strcmp(b->status, "pending") != 0) {
            printf("Pending booking not found or unauthorized.\n");
            return;
        }
        Ride *r = findRideById(db, b->rideId);
        readLine("Decision (accept/reject): ", choice, sizeof(choice));
        if (equalsIgnoreCase(choice, "accept")) {
            if (!r || !r->active || b->seatsRequested > r->availableSeats) {
                printf("Insufficient available seats.\n");
                return;
            }
            strcpy(b->status, "accepted");
            r->availableSeats -= b->seatsRequested;
            saveDB(db);
            printf("Accepted %s! Remaining seats on %s: %d\n",
                   b->bookingId, r->rideId, r->availableSeats);
        } else {
            strcpy(b->status, "rejected");
            saveDB(db);
            printf("Rejected %s.\n", b->bookingId);
        }
    } else if (strcmp(choice, "2") == 0) {
        readLine("Enter Ride ID to cancel: ", idBuf, sizeof(idBuf));
        Ride *r = findRideById(db, idBuf);
        if (!r || !equalsIgnoreCase(r->driverUserId, db->currentUserId) || !r->active) {
            printf("Active ride not found or unauthorized.\n");
            return;
        }
        r->active = 0;
        for (int j = 0; j < db->bookingCount; j++) {
            if (equalsIgnoreCase(db->bookings[j].rideId, r->rideId) &&
                (strcmp(db->bookings[j].status, "pending") == 0 ||
                 strcmp(db->bookings[j].status, "accepted") == 0)) {
                strcpy(db->bookings[j].status, "cancelled");
            }
        }
        saveDB(db);
        printf("Ride %s cancelled and related bookings updated.\n", r->rideId);
    }
}

static void viewBookingHistory(const CarpoolDB *db) {
    printf("\n--- Booking History (%s) ---\n", db->currentUserId);
    int found = 0;
    for (int i = 0; i < db->bookingCount; i++) {
        const Booking *b = &db->bookings[i];
        if (equalsIgnoreCase(b->passengerUserId, db->currentUserId) ||
            equalsIgnoreCase(b->driverUserId, db->currentUserId)) {
            found++;
            printf("[%s] Ride: %s | Role: %s | Seats: %d | INR %.2f | Status: %s\n",
                   b->bookingId, b->rideId,
                   equalsIgnoreCase(b->driverUserId, db->currentUserId) ? "DRIVER" : "PASSENGER",
                   b->seatsRequested, b->totalCost, b->status);
        }
    }
    if (!found) {
        printf("No bookings recorded yet.\n");
    }
}

int main(void) {
    CarpoolDB db;
    loadDB(&db);

    char choice[16];
    int loggedIn = 0;

    printf("===============================================\n");
    printf("  CampusPool — Student Carpool Board (C Core)  \n");
    printf("===============================================\n");

    while (!loggedIn) {
        printf("\n[1] Register Student\n[2] Login with User ID\n[0] Exit\n");
        readLine("Choose option: ", choice, sizeof(choice));
        if (strcmp(choice, "1") == 0) registerStudent(&db);
        else if (strcmp(choice, "2") == 0) loggedIn = loginStudent(&db);
        else if (strcmp(choice, "0") == 0) return 0;
        else printf("Invalid choice.\n");
    }

    while (1) {
        printf("\n--- Main Menu (%s) ---\n", db.currentUserId);
        printf("[1] Post a Ride\n");
        printf("[2] Search & Auto-Match Rides\n");
        printf("[3] Request a Seat\n");
        printf("[4] My Rides & Manage Requests\n");
        printf("[5] Booking History\n");
        printf("[0] Save & Exit\n");
        readLine("Choose option: ", choice, sizeof(choice));

        if (strcmp(choice, "1") == 0) postRide(&db);
        else if (strcmp(choice, "2") == 0) searchAndMatchRides(&db);
        else if (strcmp(choice, "3") == 0) requestSeat(&db);
        else if (strcmp(choice, "4") == 0) manageMyRidesAndRequests(&db);
        else if (strcmp(choice, "5") == 0) viewBookingHistory(&db);
        else if (strcmp(choice, "0") == 0) {
            saveDB(&db);
            printf("Data saved. Goodbye!\n");
            break;
        } else {
            printf("Invalid choice.\n");
        }
    }

    return 0;
}
