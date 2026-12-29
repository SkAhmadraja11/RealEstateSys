# WTN-FullStack-Practice — Wipro TalentNext Full Stack Lab Portfolio Specification

Version baseline: Java 17 | Spring Boot 3.2.5 | Spring Cloud 2023.0.1 | Apache Kafka 3.7 | MySQL 8.0 | Node.js 18/20 | React 18 (Create React App) | TypeScript 5 | Angular 17 (NgModule, Angular CLI) | Angular Material 17 | Postman | Git.

## Purpose

This single README defines the complete, submission-ready specification for the `WTN-FullStack-Practice` laboratory repository across 40 day folders and one assembled `Capstone-Project/` deliverable. Every day folder is designed as an independent, self-contained project with working code, tests, a strict `README.md`, and a `screenshots/` folder containing a manual capture guide (`CAPTURE.md`) and 1440x900 placeholder PNGs pending local capture.

---

## 1. Fixed Technology Set

Only the following technologies are permitted inside `WTN-FullStack-Practice/`:

- Backend: Java 17, Spring Boot 3.2.x, Spring Data JPA, Spring Security, JWT (`jjwt`), Spring Cloud 2023.0.x, Eureka, OpenFeign, Spring Cloud Gateway, Resilience4J, Apache Kafka 3.x, MySQL 8, Maven with Wrapper (`mvnw`, `mvnw.cmd`)
- Testing and Docs: JUnit 5, Mockito, MockMvc, `springdoc-openapi`, Postman
- Frontend and Runtime: React 18 via Create React App (`react-scripts`), Node.js built-in `http` module, TypeScript 5, Angular 17 with `NgModule` (`AppModule`) and Angular CLI, Angular Material 17
- Tooling: Git, plain `mvnw`, `npm`, `ng`, and shell/batch verification scripts (`scripts/verify.sh`, `scripts/verify.bat`)

Excluded technologies (must not appear anywhere in the repository): Vite, Next.js, TanStack Query, Tailwind CSS, Playwright, Docker Compose, GitHub Actions, standalone Angular components, Vitest, any ORM other than JPA, and any database other than MySQL 8.

---

## 2. Non-Negotiable Rules

1. Every day folder is an independent, self-contained project with its own `pom.xml` or `package.json`, `README.md`, `screenshots/`, and `.gitignore`.
2. Every project compiles and every test passes before progressing to the next day.
3. Java package root is strictly `com.wipro.talentnext.dayNN` (for example, `com.wipro.talentnext.day01`).
4. Angular projects (Days 25–33 and capstone frontend if Angular) bootstrap via `AppModule` (`NgModule`), never standalone components.
5. MySQL 8 runs locally on `localhost:3306`; each database-backed day documents its exact `CREATE DATABASE` statement.
6. No secrets or real credentials are committed; provide `application.properties.example` in every folder that requires configuration.
7. Documentation uses professional, past-tense implementation notes, British-neutral spelling, zero marketing tone, and zero emoji.
8. Every syllabus exercise maps 1:1 to a numbered section in that day's `README.md` and to at least one source file or test. Nothing is skipped, merged, or paraphrased away.

---

## 3. Exact Repository File Tree

```text
WTN-FullStack-Practice/
├── README.md
├── INDEX.md
├── PROGRESS.md
├── .gitignore
├── database/
│   ├── schema.sql
│   └── seed.sql
├── docs/
│   ├── ARCHITECTURE.md
│   ├── PORTS.md
│   ├── SCREENSHOT-STANDARD.md
│   └── SETUP.md
├── postman/
│   ├── WTN-Day01-Spring-REST.postman_collection.json
│   ├── WTN-Day02-06-Spring-Core.postman_collection.json
│   ├── WTN-Day08-14-Microservices.postman_collection.json
│   ├── WTN-Capstone-API.postman_collection.json
│   └── WTN-Local.postman_environment.json
├── scripts/
│   ├── verify.sh
│   └── verify.bat
│
├── Day-01-Spring-REST/
│   ├── .gitignore
│   ├── .mvn/wrapper/maven-wrapper.properties
│   ├── mvnw
│   ├── mvnw.cmd
│   ├── pom.xml
│   ├── README.md
│   ├── postman/
│   │   └── Day-01-Student-REST.postman_collection.json
│   ├── screenshots/
│   │   ├── CAPTURE.md
│   │   ├── 01-terminal-mvn-test.png
│   │   ├── 02-postman-post-201-location.png
│   │   ├── 03-postman-get-all-200.png
│   │   ├── 04-postman-get-by-id-404.png
│   │   ├── 05-postman-put-200.png
│   │   ├── 06-postman-patch-200.png
│   │   └── 07-postman-delete-204.png
│   └── src/
│       ├── main/java/com/wipro/talentnext/day01/
│       │   ├── Day01Application.java
│       │   ├── controller/StudentController.java
│       │   └── model/Student.java
│       ├── main/resources/application.properties
│       └── test/java/com/wipro/talentnext/day01/StudentControllerTest.java
│
├── Day-02-Spring-Data-JPA/            (pom.xml, mvnw, mvnw.cmd, .mvn/, application.properties.example, README.md, .gitignore, sql/verify.sql, screenshots/, src/)
├── Day-03-JPA-Advanced/               (pom.xml, mvnw, mvnw.cmd, .mvn/, application.properties.example, README.md, .gitignore, sql/verify.sql, screenshots/, src/)
├── Day-04-Exception-Handling/         (pom.xml, mvnw, mvnw.cmd, .mvn/, application.properties.example, README.md, .gitignore, screenshots/, src/)
├── Day-05-Spring-Testing/             (pom.xml, mvnw, mvnw.cmd, .mvn/, application.properties.example, README.md, .gitignore, screenshots/, src/)
├── Day-06-OpenAPI-Documentation/      (pom.xml, mvnw, mvnw.cmd, .mvn/, application.properties.example, openapi.json, README.md, .gitignore, screenshots/, src/)
├── Day-07-Monolith-Baseline/          (pom.xml, mvnw, mvnw.cmd, .mvn/, application.properties.example, README.md, .gitignore, screenshots/, src/)
│
├── Day-08-Microservices-Split/
│   ├── .gitignore
│   ├── README.md
│   ├── screenshots/ (CAPTURE.md + PNG placeholders)
│   ├── student-service/               (pom.xml, mvnw, mvnw.cmd, application.properties.example, src/, port 8081, studentdb)
│   ├── course-service/                (pom.xml, mvnw, mvnw.cmd, application.properties.example, src/, port 8082, coursedb)
│   └── marks-service/                 (pom.xml, mvnw, mvnw.cmd, application.properties.example, src/, port 8083, marksdb)
│
├── Day-09-Eureka-Discovery/
│   ├── .gitignore
│   ├── README.md
│   ├── screenshots/ (CAPTURE.md + PNG placeholders)
│   ├── eureka-server/                 (pom.xml, mvnw, mvnw.cmd, application.properties.example, src/, port 8761)
│   ├── student-service/
│   ├── course-service/
│   └── marks-service/
│
├── Day-10-Feign-LoadBalancer/
│   ├── .gitignore
│   ├── README.md
│   ├── screenshots/ (CAPTURE.md + PNG placeholders)
│   ├── eureka-server/
│   ├── student-service/
│   ├── course-service/
│   └── marks-service/                 (OpenFeign + load-balanced calls + timeout + fallback)
│
├── Day-11-API-Gateway/
│   ├── .gitignore
│   ├── README.md
│   ├── screenshots/ (CAPTURE.md + PNG placeholders)
│   ├── eureka-server/
│   ├── api-gateway/                   (pom.xml, mvnw, mvnw.cmd, application.properties.example, src/, port 8080)
│   ├── student-service/
│   ├── course-service/
│   └── marks-service/
│
├── Day-12-Circuit-Breaker/
│   ├── .gitignore
│   ├── README.md
│   ├── screenshots/ (CAPTURE.md + PNG placeholders)
│   ├── eureka-server/
│   ├── api-gateway/
│   ├── student-service/
│   ├── course-service/
│   └── marks-service/                 (Resilience4J: slidingWindow=10, failureRate=50, waitDuration=10s)
│
├── Day-13-Kafka-Events/
│   ├── .gitignore
│   ├── README.md
│   ├── screenshots/ (CAPTURE.md + PNG placeholders)
│   ├── eureka-server/
│   ├── api-gateway/
│   ├── student-service/               (Kafka producer: student-events, 3 partitions)
│   ├── course-service/
│   └── marks-service/                 (Kafka consumer: manual ack + idempotency key)
│
├── Day-14-GenAI-Backend-Eval/
│   ├── .gitignore
│   ├── README.md
│   ├── screenshots/ (CAPTURE.md + PNG placeholders)
│   ├── genai-log/
│   │   ├── prompt-log.md
│   │   ├── generated-tests.md
│   │   ├── exception-triage.md
│   │   ├── sql-review.md
│   │   └── code-review-notes.md
│   ├── eureka-server/
│   ├── api-gateway/
│   ├── student-service/
│   ├── course-service/
│   └── marks-service/
│
├── Day-15-React-Components/           (package.json [CRA], public/, src/, README.md, .gitignore, screenshots/)
├── Day-16-JSX-Composition/            (package.json [CRA], public/, src/, README.md, .gitignore, screenshots/)
├── Day-17-Props-State/                (package.json [CRA], public/, src/, README.md, .gitignore, screenshots/)
├── Day-18-Events-Refs-Lifecycle/      (package.json [CRA], public/, src/, README.md, .gitignore, screenshots/)
├── Day-19-Forms-Controlled/           (package.json [CRA], public/, src/, README.md, .gitignore, screenshots/)
├── Day-20-HOC-RenderProps/            (package.json [CRA], public/, src/, README.md, .gitignore, screenshots/)
├── Day-21-Context-Router/             (package.json [CRA], public/, src/, README.md, .gitignore, screenshots/)
├── Day-22-Nested-Routing-NodeJS/      (package.json [CRA], public/, src/, node-server/, README.md, .gitignore, screenshots/)
├── Day-23-React-Backend-Integration/  (package.json [CRA], public/, src/, .env.example, README.md, .gitignore, screenshots/)
├── Day-24-TypeScript/                 (package.json, tsconfig.json [strict], src/, README.md, .gitignore, screenshots/)
├── Day-25-Angular-CLI/                (package.json, angular.json, src/app/app.module.ts, README.md, .gitignore, screenshots/)
├── Day-26-Data-Binding/               (package.json, angular.json, src/app/app.module.ts, README.md, .gitignore, screenshots/)
├── Day-27-Directives-Pipes/           (package.json, angular.json, src/app/app.module.ts, README.md, .gitignore, screenshots/)
├── Day-28-Component-Communication/    (package.json, angular.json, src/app/app.module.ts, README.md, .gitignore, screenshots/)
├── Day-29-Lifecycle-Hooks/            (package.json, angular.json, src/app/app.module.ts, README.md, .gitignore, screenshots/)
├── Day-30-Services-DI/                (package.json, angular.json, src/app/app.module.ts, README.md, .gitignore, screenshots/)
├── Day-31-Routing-HttpClient/         (package.json, angular.json, src/app/app.module.ts, README.md, .gitignore, screenshots/)
├── Day-32-Angular-Forms/              (package.json, angular.json, src/app/app.module.ts, README.md, .gitignore, screenshots/)
├── Day-33-Angular-Material/           (package.json, angular.json, src/app/app.module.ts, README.md, .gitignore, screenshots/)
│
├── Day-34-Capstone-Architecture/
│   ├── .gitignore
│   ├── README.md
│   ├── docs/
│   │   ├── ER-DIAGRAM.md
│   │   ├── ENDPOINTS.md
│   │   └── KAFKA-EVENTS.md
│   └── screenshots/ (CAPTURE.md + PNG placeholders)
│
├── Day-35-Capstone-Backend/
│   ├── .gitignore
│   ├── README.md
│   ├── screenshots/ (CAPTURE.md + PNG placeholders)
│   ├── student-service/
│   ├── course-service/
│   └── marks-service/
│
├── Day-36-Capstone-Security/
│   ├── .gitignore
│   ├── README.md
│   ├── screenshots/ (CAPTURE.md + PNG placeholders)
│   ├── eureka-server/
│   ├── api-gateway/
│   ├── student-service/
│   ├── course-service/
│   └── marks-service/
│
├── Day-37-Capstone-Frontend/
│   ├── .gitignore
│   ├── README.md
│   ├── screenshots/ (CAPTURE.md + PNG placeholders)
│   ├── web-app/                       (React 18 CRA or Angular 17 NgModule frontend, login/register/dashboard/courses/marks)
│   ├── eureka-server/
│   ├── api-gateway/
│   ├── student-service/
│   ├── course-service/
│   └── marks-service/
│
├── Day-38-Capstone-Kafka-Resilience/
│   ├── .gitignore
│   ├── README.md
│   ├── screenshots/ (CAPTURE.md + PNG placeholders)
│   ├── eureka-server/
│   ├── api-gateway/
│   ├── student-service/
│   ├── course-service/
│   └── marks-service/
│
├── Day-39-Capstone-Testing/
│   ├── .gitignore
│   ├── README.md
│   ├── defect-log.md
│   ├── genai-debug-log.md
│   ├── postman/
│   ├── screenshots/ (CAPTURE.md + PNG placeholders)
│   ├── eureka-server/
│   ├── api-gateway/
│   ├── student-service/
│   ├── course-service/
│   ├── marks-service/
│   └── web-app/
│
├── Day-40-Capstone-Demo/
│   ├── .gitignore
│   ├── README.md
│   ├── demo-script.md                 (12-step demonstration script)
│   ├── demo-accounts.md               (seeded fake demo accounts)
│   ├── video-shot-list.md
│   ├── screenshots/ (CAPTURE.md + PNG placeholders)
│   ├── eureka-server/
│   ├── api-gateway/
│   ├── student-service/
│   ├── course-service/
│   ├── marks-service/
│   └── web-app/
│
└── Capstone-Project/
    ├── .gitignore
    ├── README.md
    ├── database/ (schema.sql, seed.sql)
    ├── postman/
    ├── screenshots/
    ├── eureka-server/
    ├── api-gateway/
    ├── student-service/
    ├── course-service/
    ├── marks-service/
    └── web-app/
```

---

## 4. Mandatory Day README Template

Every `Day-NN-*/README.md` follows these exact sections in order:

1. `# Day NN — <Title>`
2. Version line: Java/Node/Angular versions and test count
3. `## Objective` (2 sentences stating the capability proven)
4. `## Concepts Covered` (bullet list matching syllabus wording)
5. `## Prerequisites` (JDK, Node, MySQL, Kafka, ports)
6. `## Project Structure` (annotated tree referencing only existing files)
7. `## Setup and Run` (copy-paste commands valid from the folder root)
8. `## Exercise Walkthrough` (one numbered subsection per exercise: Goal, Steps, Implementation, Files, Expected Output)
9. `## API Contract` (table: method, path, request body, status codes, sample response)
10. `## Database` (exact `CREATE DATABASE`, DDL, seed rows, verification query)
11. `## Tests` (how to run, what each test proves, expected output)
12. `## Screenshots` (table: filename, caption, expected result — every row resolves to a committed PNG)
13. `## Observations` (what broke, diagnosis, fix)
14. `## Viva Questions` (8 questions with model answers)
15. `## Common Errors` (5 real errors and their fixes)
16. `## Manual Capture Checklist` (Windows Snipping Tool / `Win+Shift+S` first, Mac/Linux alternatives)

---

## 5. Screenshot Specification (Manual Capture)

- Directory: `screenshots/` inside every day folder.
- Format: PNG, `1440x900`, browser chrome cropped, compressed under `500 KB`.
- Naming convention: `NN-kebab-slug.png` (for example, `01-swagger-get-students-200.png`, `03-postman-400-validation.png`).
- Coverage: every exercise produces at least one screenshot, covering Swagger UI responses, Postman request/response panes, terminal test runs, desktop browser views, React/Angular component states, MySQL result grids, Eureka dashboard, Gateway routing, circuit breaker `OPEN` state, and Kafka producer/consumer console logs.
- Redaction: mask emails, JWT tokens, phone numbers, and local machine paths. Use seeded synthetic data exclusively.
- Per-day guide: `screenshots/CAPTURE.md` lists filename, URL or command, viewport, visible elements, redaction requirements, and expected result.
- Placeholders: commit a `1440x900` placeholder PNG matching every listed filename and track pending manual captures in `PROGRESS.md`.
- Windows-first capture instructions: use `Win+Shift+S` (Snipping Tool) in Rectangular mode or DevTools responsive viewport set to `1440x900` -> `Capture screenshot`; macOS alternative: `Cmd+Shift+4` (then `Space`) or Preview; Linux alternative: `gnome-screenshot` / Spectacle.

---

## 6. Day-by-Day Technical Requirements and Port Allocation

| Day | Folder | Primary Port(s) | Required Technical Scope |
| --- | --- | --- | --- |
| D01 | `Day-01-Spring-REST` | `8090` | `Student`, `StudentController`, in-memory `ConcurrentHashMap`, five verbs, `201` + `Location`, `204`, `404`, MockMvc, Postman collection |
| D02 | `Day-02-Spring-Data-JPA` | `8091` | MySQL `studentdb`, `application.properties.example`, `@Entity`, `JpaRepository`, `findByDepartment`, `findByStudentName`, `findByMarksGreaterThan`, SQL verification |
| D03 | `Day-03-JPA-Advanced` | `8092` | `Pageable` + `Sort`, `@OneToOne Address`, `@OneToMany Department-Student`, `@ManyToMany Student-Course`, 3 JPQL `@Query` methods, `JOIN FETCH` (N+1 fix), pagination envelope |
| D04 | `Day-04-Exception-Handling` | `8093` | 3 custom exceptions, `@RestControllerAdvice` + `@ExceptionHandler`, `@Valid` (`@NotBlank`, `@Email`, `@Min`, `@Max`), field-error map, `400`/`404`/`409` mappings |
| D05 | `Day-05-Spring-Testing` | `8094` | JUnit 5 + Mockito (`@Mock`, `@InjectMocks`, `when`/`thenReturn`, `verify`), `@WebMvcTest` MockMvc tests, service-layer coverage |
| D06 | `Day-06-OpenAPI-Documentation` | `8095` | `springdoc-openapi`, `@Operation`/`@ApiResponse`/`@Schema`, grouped tags, Swagger UI, committed `openapi.json` |
| D07 | `Day-07-Monolith-Baseline` | `8096` | 4-module monolith in one Spring Boot app, dependency map, Mermaid architecture diagram |
| D08 | `Day-08-Microservices-Split` | `8081`, `8082`, `8083` | Three independent services with separate MySQL schemas `studentdb`, `coursedb`, `marksdb` |
| D09 | `Day-09-Eureka-Discovery` | `8761`, `8081–8083` | Eureka server on `8761`, all 3 services registered, dashboard capture, Actuator health indicators |
| D10 | `Day-10-Feign-LoadBalancer` | `8761`, `8081–8083` | OpenFeign client with load-balanced calls, connect/read timeout configuration, fallback path |
| D11 | `Day-11-API-Gateway` | `8080`, `8761`, `8081–8083` | Spring Cloud Gateway routes `/api/students`, `/api/courses`, `/api/marks`, discovery locator, direct-vs-gateway table |
| D12 | `Day-12-Circuit-Breaker` | `8080`, `8761`, `8081–8083` | Resilience4J on Feign call: `slidingWindowSize=10`, `failureRateThreshold=50`, `waitDurationInOpenState=10s`, fallback, `CLOSED`/`OPEN`/`HALF_OPEN` captures |
| D13 | `Day-13-Kafka-Events` | `9092`, `8080`, `8761`, `8081–8083` | Kafka topic `student-events` (3 partitions), producer on registration, consumer in `marks-service`, JSON schema payload, manual ack, idempotency key |
| D14 | `Day-14-GenAI-Backend-Eval` | `8080`, `8761`, `8081–8083` | Committed prompt log, generated test cases, exception triage walkthrough, SQL review, code-review notes, assembled backend |
| D15 | `Day-15-React-Components` | `3000` | Create React App scaffold, structure tour, `Welcome`, `Header`, `Footer`, `StudentList`, `StudentDetails` |
| D16 | `Day-16-JSX-Composition` | `3000` | `StudentCard` composition, 5 student records, stable `key` props |
| D17 | `Day-17-Props-State` | `3000` | Props contract, `useState` counter, marks calculator (total/average/pass-fail), search filter |
| D18 | `Day-18-Events-Refs-Lifecycle` | `3000` | `onClick`/`onChange`/`onSubmit`, `useRef` focus and value reads, class lifecycle equivalents via `useEffect` with cleanup |
| D19 | `Day-19-Forms-Controlled` | `3000` | Controlled and uncontrolled registration forms, validation rules, submitted summary panel |
| D20 | `Day-20-HOC-RenderProps` | `3000` | `withLogger` HOC wrapping `StudentList` and `CourseList`, render-props `DataFetcher`, comparison table |
| D21 | `Day-21-Context-Router` | `3000` | React Router (`Home`, `Student`, `Courses`, `About`), `AuthContext`, `ProtectedRoute`, redirect on logout |
| D22 | `Day-22-Nested-Routing-NodeJS` | `3000`, `4100` | Nested routes, `/students/:id` with `useParams`, Node `http` JSON server, buffers, streams, `fs` demos |
| D23 | `Day-23-React-Backend-Integration` | `3000`, `8080` | Axios client with interceptors, full CRUD against Spring Boot, loading/error states, React mini project assembled |
| D24 | `Day-24-TypeScript` | CLI | Typed variables, arrays, functions, `Student` class, inheritance, interfaces, typed collection rendering, `strict: true` |
| D25 | `Day-25-Angular-CLI` | `4200` | `ng new student-angular-app`, structure tour, `Header`/`Footer`/`Home`/`Student` components, `AppModule` |
| D26 | `Day-26-Data-Binding` | `4200` | Interpolation, property binding, event binding, `ngModel` two-way binding, profile page |
| D27 | `Day-27-Directives-Pipes` | `4200` | `@if`/`@for`/`@switch` alongside `*ngIf`/`*ngFor`/`*ngSwitch`, `ngClass`/`ngStyle`, `upper`/`lower`/`date`/`currency`/`decimal` pipes, department filter |
| D28 | `Day-28-Component-Communication` | `4200` | `@Input`/`@Output`/`EventEmitter`, reusable `StudentCard`, parent list rendering |
| D29 | `Day-29-Lifecycle-Hooks` | `4200` | All 8 Angular lifecycle hooks logged, `ngOnInit` load, `ngOnChanges` tracking, `ngOnDestroy` cleanup |
| D30 | `Day-30-Services-DI` | `4200` | `StudentService` with 5 CRUD methods, `providedIn: 'root'`, constructor injection |
| D31 | `Day-31-Routing-HttpClient` | `4200` | Routes `/home`, `/students`, `/students/:id`, `/add-student`, `RouterLink`/`RouterOutlet`, `HttpClient` GET/POST/PUT/DELETE, loading/error states |
| D32 | `Day-32-Angular-Forms` | `4200` | Template-driven form, reactive form via `FormBuilder`, `required`/`minLength`/`email`/`pattern`/`min`/`max`, inline errors, POST to backend |
| D33 | `Day-33-Angular-Material` | `4200` | `MatToolbar`, `MatSidenav`, `MatTable` (`MatPaginator`, `MatSort`), `MatFormField`, `MatInput`, `MatButton`, `MatDialog` confirm delete |
| D34 | `Day-34-Capstone-Architecture` | Docs | Module list, service boundaries, ER diagram, endpoint catalogue, Kafka event catalogue, Mermaid diagrams |
| D35 | `Day-35-Capstone-Backend` | `8081–8083` | Three secured microservices with Spring Data JPA and MySQL 8 |
| D36 | `Day-36-Capstone-Security` | `8080`, `8761`, `8081–8083` | Eureka, Gateway, Spring Security, JWT HS256 (15 min expiry), `ADMIN`/`FACULTY`/`STUDENT` roles, `@PreAuthorize`, `401` vs `403` tests |
| D37 | `Day-37-Capstone-Frontend` | `4200` / `3000`, `8080` | Login, registration, dashboard, course and marks pages, token storage |
| D38 | `Day-38-Capstone-Kafka-Resilience` | `9092`, `8080`, `8761`, `8081–8083` | Cross-service Kafka producer/consumer, notification consumer, Resilience4J, failure drill |
| D39 | `Day-39-Capstone-Testing` | All | JUnit + Mockito suites, frontend form tests, Postman run, GenAI debug log, defect log |
| D40 | `Day-40-Capstone-Demo` | All | 12-step demo script, seeded demo accounts, screenshot gallery, video shot list |

Note on `docs/PORTS.md`: D01–D07 use `8090–8096`; microservices use `8081–8083`; Eureka uses `8761`; Gateway uses `8080`; Kafka uses `9092`; MySQL uses `3306`; CRA React apps use `3000` (with Node HTTP demo on `4100`); Angular apps use `4200`.

---

## 7. Phased Execution Plan

- **Phase P1**: Root scaffolding (`README.md`, `INDEX.md`, `PROGRESS.md`, `.gitignore`, `database/`, `docs/`, `postman/`, `scripts/verify.sh`, `scripts/verify.bat`) and `Day-01-Spring-REST` to `Day-06-OpenAPI-Documentation`. Pause for review.
- **Phase P2**: `Day-07-Monolith-Baseline` to `Day-14-GenAI-Backend-Eval`. Pause for review.
- **Phase P3**: `Day-15-React-Components` to `Day-23-React-Backend-Integration`. Pause for review.
- **Phase P4**: `Day-24-TypeScript` to `Day-33-Angular-Material`. Pause for review.
- **Phase P5**: `Day-34-Capstone-Architecture` to `Day-40-Capstone-Demo`, `Capstone-Project/`, and final verification pass.

---

## 8. Verification Contract (`scripts/verify.sh` and `scripts/verify.bat`)

1. Run `./mvnw -q test` (or `mvnw.cmd -q test` on Windows) inside every Java module.
2. Run `npm run build` inside every React CRA module and `npx tsc --noEmit` inside `Day-24-TypeScript`.
3. Run `ng build` inside every Angular 17 module.
4. Parse every `Day-NN-*/README.md` `## Screenshots` table and assert each referenced PNG resolves to an existing file in `screenshots/`.
5. Confirm zero `TODO` comments, zero empty folders, and zero committed `application.properties` files containing real passwords or secrets.

---

## 9. P1 README Skeleton — `Day-01-Spring-REST/README.md`

```markdown
# Day 01 — Spring Boot REST Fundamentals

Java 17 | Spring Boot 3.2.5 | Maven Wrapper | Tests: 6 passing

## Objective

This lab implements a standalone Spring Boot REST service managing student records in memory across all five standard HTTP verbs with accurate status semantics. It demonstrates clean resource modelling, `ResponseEntity` control over headers and status codes, and API verification through MockMvc and Postman.

## Concepts Covered

- Spring Boot application bootstrap (`@SpringBootApplication`)
- REST controller design (`@RestController`, `@RequestMapping`)
- HTTP verb mapping (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`)
- Status codes and response headers (`200 OK`, `201 Created` with `Location`, `204 No Content`, `404 Not Found`)
- Thread-safe in-memory storage using `ConcurrentHashMap` and `AtomicLong`
- API verification using MockMvc and a committed Postman collection

## Prerequisites

- JDK 17 (`java -version`)
- Maven Wrapper (`./mvnw` or `mvnw.cmd`, bundled in this directory)
- Port `8090` available locally
- Postman (optional, for importing the bundled collection)

## Project Structure

Day-01-Spring-REST/
├── .gitignore
├── .mvn/wrapper/maven-wrapper.properties
├── mvnw
├── mvnw.cmd
├── pom.xml
├── README.md
├── postman/
│   └── Day-01-Student-REST.postman_collection.json
├── screenshots/
│   ├── CAPTURE.md
│   ├── 01-terminal-mvn-test.png
│   ├── 02-postman-post-201-location.png
│   ├── 03-postman-get-all-200.png
│   ├── 04-postman-get-by-id-404.png
│   ├── 05-postman-put-200.png
│   ├── 06-postman-patch-200.png
│   └── 07-postman-delete-204.png
└── src/
    ├── main/
    │   ├── java/com/wipro/talentnext/day01/
    │   │   ├── Day01Application.java
    │   │   ├── controller/StudentController.java
    │   │   └── model/Student.java
    │   └── resources/application.properties
    └── test/
        └── java/com/wipro/talentnext/day01/StudentControllerTest.java

## Setup and Run

Windows (PowerShell / Command Prompt):
    cd Day-01-Spring-REST
    mvnw.cmd test
    mvnw.cmd spring-boot:run

macOS / Linux:
    cd Day-01-Spring-REST
    ./mvnw test
    ./mvnw spring-boot:run

## Exercise Walkthrough

### Exercise 1: Student Domain Model and In-Memory Store
- Goal: Define the `Student` model and initialise seeded synthetic records without a database dependency.
- Steps: Create `Student` with `id`, `studentName`, `email`, `department`, and `marks`; initialise five seeded records inside a `ConcurrentHashMap`.
- Implementation: Implemented `Student` with constructors and standard accessors, alongside `AtomicLong` ID generation starting at `6`.
- Files: `src/main/java/com/wipro/talentnext/day01/model/Student.java`
- Expected Output: Application starts with five pre-loaded records served from `GET /api/students`.

### Exercise 2: Five-Verb StudentController
- Goal: Expose `GET`, `POST`, `PUT`, `PATCH`, and `DELETE` endpoints with accurate HTTP status codes and response headers.
- Steps: Map `/api/students` and `/api/students/{id}`; build the `Location` URI on `POST` using `ServletUriComponentsBuilder`; return `204` on `DELETE` and `404` when an ID is absent.
- Implementation: Implemented `StudentController` returning typed `ResponseEntity` instances across all handler methods.
- Files: `src/main/java/com/wipro/talentnext/day01/controller/StudentController.java`
- Expected Output: `POST` returns `201 Created` with `Location: http://localhost:8090/api/students/6`; `DELETE` returns `204 No Content`; absent IDs return `404 Not Found`.

### Exercise 3: MockMvc Suite and Postman Collection
- Goal: Verify every endpoint and failure path automatically via MockMvc and manually via Postman.
- Steps: Implement JUnit 5 `@WebMvcTest` cases covering collection read, create with `Location`, missing ID `404`, `PUT`, `PATCH`, and `DELETE`; export a Postman v2.1 collection.
- Implementation: Added `StudentControllerTest` and committed `postman/Day-01-Student-REST.postman_collection.json`.
- Files: `src/test/java/com/wipro/talentnext/day01/StudentControllerTest.java`, `postman/Day-01-Student-REST.postman_collection.json`
- Expected Output: Six passing MockMvc tests and matching Postman assertions.

## API Contract

| Method | Path | Request Body | Status Codes | Sample Response |
| --- | --- | --- | --- | --- |
| GET | `/api/students` | None | `200` | `[{"id":1,"studentName":"Aarav Sharma","email":"aarav.s@example.edu","department":"CSE","marks":88}]` |
| GET | `/api/students/{id}` | None | `200`, `404` | `{"id":1,"studentName":"Aarav Sharma","email":"aarav.s@example.edu","department":"CSE","marks":88}` |
| POST | `/api/students` | `Student` JSON (no `id`) | `201` (`Location`) | `{"id":6,"studentName":"Meera Nair","email":"meera.n@example.edu","department":"ECE","marks":91}` |
| PUT | `/api/students/{id}` | Full `Student` JSON | `200`, `404` | Updated `Student` JSON |
| PATCH | `/api/students/{id}` | Partial JSON object | `200`, `404` | Updated `Student` JSON |
| DELETE | `/api/students/{id}` | None | `204`, `404` | Empty body |

## Database

This day uses an in-memory `ConcurrentHashMap<Long, Student>` store to isolate REST semantics from persistence.

- `CREATE DATABASE`: Not applicable until Day 02 (`CREATE DATABASE studentdb;`).
- DDL used: None.
- Seed rows: 5 synthetic records initialised on controller construction.
- Verification query: `curl -i http://localhost:8090/api/students`

## Tests

Run command: `./mvnw test` (Windows: `mvnw.cmd test`)

| Test Method | What It Proves |
| --- | --- |
| `getAllStudentsReturnsSeededRecords` | `GET /api/students` returns `200` with 5 seeded rows |
| `getStudentByIdReturns404WhenMissing` | Absent ID returns `404 Not Found` |
| `createStudentReturns201AndLocationHeader` | `POST` assigns an ID and returns `Location` |
| `updateStudentReplacesRecord` | `PUT` replaces fields and returns `200` |
| `patchStudentUpdatesProvidedFieldsOnly` | `PATCH` mutates supplied attributes without clearing others |
| `deleteStudentReturns204AndRemovesRecord` | `DELETE` returns `204` and subsequent `GET` returns `404` |

Expected output: `Tests run: 6, Failures: 0, Errors: 0, Skipped: 0`.

## Screenshots

| Filename | Caption | Expected Result |
| --- | --- | --- |
| `01-terminal-mvn-test.png` | Maven test summary | 6 passing tests with exit code 0 |
| `02-postman-post-201-location.png` | POST create student | Status `201 Created` with `Location` header visible |
| `03-postman-get-all-200.png` | GET all students | JSON array containing seeded and created records |
| `04-postman-get-by-id-404.png` | GET missing ID | Status `404 Not Found` |
| `05-postman-put-200.png` | PUT update student | Status `200 OK` with updated record |
| `06-postman-patch-200.png` | PATCH partial update | Status `200 OK` with only patched field modified |
| `07-postman-delete-204.png` | DELETE student | Status `204 No Content` with empty body |

## Observations

- Initial drafts returned `200 OK` on `POST` creation instead of `201 Created`; updated to `ResponseEntity.created(location).body(saved)` with `ServletUriComponentsBuilder`.
- Shared in-memory state caused ordering sensitivity across MockMvc methods; resolved by exposing a reset helper invoked inside `@BeforeEach`.
- Synthetic emails were normalised to `@example.edu` so no personal addresses appear in documentation or screenshots.

## Viva Questions

1. **Why should `POST` return `201 Created` with a `Location` header?** It confirms resource creation and supplies the canonical URI for the newly created resource per RFC 9110.
2. **What distinguishes `PUT` from `PATCH`?** `PUT` is idempotent and replaces the entire resource representation; `PATCH` applies a partial update to specified fields.
3. **Why does `DELETE` return `204 No Content`?** The removal succeeded and no response body is needed to represent the deleted record.
4. **Why use `ConcurrentHashMap` rather than `HashMap` in a Spring controller?** Spring controllers are singleton beans accessed concurrently by servlet threads, so mutable state must be thread-safe.
5. **What does `@RestController` combine?** It combines `@Controller` and `@ResponseBody`, serialising return values directly via Jackson.
6. **How does `ServletUriComponentsBuilder.fromCurrentRequest()` avoid hardcoded hosts?** It derives scheme, host, port, and path dynamically from the incoming request.
7. **Why return `ResponseEntity<T>` instead of a bare model object?** It enables explicit control over HTTP status codes, headers, and conditional error responses.
8. **What happens when a client submits malformed JSON to `@RequestBody`?** Spring raises `HttpMessageNotReadableException` and responds with `400 Bad Request`.

## Common Errors

1. **Port `8090` already in use** — Stop the occupying process or start with `--server.port=8099`.
2. **`415 Unsupported Media Type` on `POST`/`PUT`** — Include header `Content-Type: application/json`.
3. **`405 Method Not Allowed`** — Verify the URL includes `/{id}` for `PUT`, `PATCH`, and `DELETE`.
4. **Cross-test state leakage in MockMvc** — Reset and re-seed the in-memory store inside `@BeforeEach`.
5. **Jackson `InvalidDefinitionException`** — Ensure `Student` exposes public getters and setters.

## Manual Capture Checklist

Capture at `1440x900`, crop browser/OS chrome, keep each PNG under `500 KB`, and mask local user paths.

- Windows (primary): Open Snipping Tool via `Win+Shift+S` (Rectangular mode), capture, save under `screenshots/` with the exact filename listed above.
- macOS: Press `Cmd+Shift+4` (drag area or press `Space` for window) and save as PNG.
- Linux: Use `gnome-screenshot` or Spectacle and crop to `1440x900`.

- [ ] `01-terminal-mvn-test.png` — terminal run of `mvnw.cmd test`
- [ ] `02-postman-post-201-location.png` — Postman `POST /api/students` response headers
- [ ] `03-postman-get-all-200.png` — Postman `GET /api/students` JSON body
- [ ] `04-postman-get-by-id-404.png` — Postman `GET /api/students/999` status `404`
- [ ] `05-postman-put-200.png` — Postman `PUT /api/students/1` status `200`
- [ ] `06-postman-patch-200.png` — Postman `PATCH /api/students/1` status `200`
- [ ] `07-postman-delete-204.png` — Postman `DELETE /api/students/6` status `204`
```

---

## 10. Definition of Done

- Clean clone, documented local setup (`docs/SETUP.md`), and `scripts/verify.sh` / `scripts/verify.bat` exit `0`.
- All 40 day folders and `Capstone-Project/` present with working code, complete `README.md`, and `screenshots/` containing `CAPTURE.md` plus `1440x900` PNGs.
- Every syllabus exercise traceable via `INDEX.md`.
- Zero broken image links, zero empty folders, zero `TODO` comments, zero committed secrets, and zero excluded tools.
- Swagger UI, Eureka dashboard, Spring Cloud Gateway routing, Resilience4J states, and Kafka producer/consumer flows demonstrably captured.
