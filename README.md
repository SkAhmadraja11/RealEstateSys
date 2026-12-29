# Wipro TalentNext Full Stack Lab Portfolio (`WTN-FullStack-Practice`)

Single-file repository README documenting all 40 day tasks step by step (`Day-01` through `Day-40`) using the fixed technology stack: Java 17, Spring Boot 3.2.x, Spring Data JPA, Spring Security, JWT (`jjwt`), Spring Cloud 2023.0.x, Eureka, OpenFeign, Spring Cloud Gateway, Resilience4J, Apache Kafka 3.x, MySQL 8, Maven Wrapper, JUnit 5, Mockito, MockMvc, `springdoc-openapi`, React 18 (Create React App), Node.js `http`, TypeScript 5, Angular 17 (`NgModule`, Angular CLI), Angular Material, Postman, and Git.

> **Note on screenshots:** The images in `screenshots/` are illustrative reference mockups representing the expected Swagger UI, Eureka dashboard, and Maven/CRA terminal outputs. Replace them with live local captures (`Win+Shift+S` at `1440x900`, redacted emails/tokens/paths) when running the Java/MySQL/Kafka services on your machine.

---

## Preview Screenshots

### Swagger UI — Student REST API (`Day 01 / Day 06`)
![Swagger UI preview showing GET /api/students 200 OK and POST /api/students 201 Created](screenshots/01-swagger-get-students-200.jpg)

### Eureka Service Discovery Dashboard (`Day 09 / Day 11 / Day 36`)
![Eureka dashboard preview showing STUDENT-SERVICE, COURSE-SERVICE, and MARKS-SERVICE UP](screenshots/02-eureka-dashboard-8761.jpg)

### Terminal Verification — Maven Tests & React CRA Build (`Day 05 / Day 15 / Day 39`)
![Terminal preview showing Maven unit test summary and react-scripts production build output](screenshots/03-terminal-mvn-and-cra-build.jpg)

---

## Port Allocation

| Component | Port | Notes |
| --- | --- | --- |
| Day 01–07 Spring Boot apps | `8090–8096` | Standalone labs |
| `student-service` | `8081` | Schema: `studentdb` |
| `course-service` | `8082` | Schema: `coursedb` |
| `marks-service` | `8083` | Schema: `marksdb` |
| `eureka-server` | `8761` | Service registry |
| `api-gateway` | `8080` | Single entry point |
| Apache Kafka | `9092` | Topic: `student-events` (3 partitions) |
| MySQL 8 | `3306` | Local instance |
| React 18 (CRA) | `3000` | Node `http` demo on `4100` |
| Angular 17 (`NgModule`) | `4200` | Angular CLI dev server |

---

## Day-by-Day Task Log (Day 01 – Day 40)

### Phase 1 — Spring Core, JPA, Testing & OpenAPI (Days 01–06)

- **Day 01 — Spring REST** (`8090`, `com.wipro.talentnext.day01`): `Student` model and `StudentController` over a thread-safe `ConcurrentHashMap` supporting `GET`, `POST` (`201 Created` + `Location`), `PUT` (`200`), `PATCH` (`200`), `DELETE` (`204`), and `404` for missing IDs, plus a Postman collection and MockMvc tests. *Shot:* `screenshots/01-swagger-get-students-200.jpg`.
- **Day 02 — Spring Data JPA** (`8091`): Local MySQL `studentdb` (`CREATE DATABASE studentdb;`), `application.properties.example`, `@Entity` mapping, `JpaRepository` with `findByDepartment`, `findByStudentName`, and `findByMarksGreaterThan`, plus SQL verification queries.
- **Day 03 — JPA Advanced** (`8092`): `Pageable` + `Sort` endpoints with pagination metadata envelope, `@OneToOne` `Address`, `@OneToMany` `Department–Student`, `@ManyToMany` `Student–Course`, three JPQL `@Query` methods, and `JOIN FETCH` to eliminate N+1 queries.
- **Day 04 — Exception Handling** (`8093`): Three custom exceptions, `@RestControllerAdvice` with `@ExceptionHandler`, `@Valid` (`@NotBlank`, `@Email`, `@Min`, `@Max`), structured field-error map, and `400`/`404`/`409` status mappings.
- **Day 05 — Spring Testing** (`8094`): JUnit 5 + Mockito (`@Mock`, `@InjectMocks`, `when`/`thenReturn`, `verify`), `@WebMvcTest` MockMvc integration tests, and service-layer coverage verification. *Shot:* `screenshots/03-terminal-mvn-and-cra-build.jpg`.
- **Day 06 — OpenAPI Documentation** (`8095`): `springdoc-openapi`, `@Operation`, `@ApiResponse`, `@Schema`, grouped tags, Swagger UI at `/swagger-ui.html`, and exported `openapi.json`. *Shot:* `screenshots/01-swagger-get-students-200.jpg`.

### Phase 2 — Monolith to Microservices, Resilience & Kafka (Days 07–14)

- **Day 07 — Monolith Baseline** (`8096`): Four-module Spring Boot monolith (`student`, `course`, `marks`, `common`), module dependency map, and Mermaid architecture diagram.
- **Day 08 — Microservices Split** (`8081`, `8082`, `8083`): Split into `student-service` (`studentdb`), `course-service` (`coursedb`), and `marks-service` (`marksdb`) with independent `pom.xml` builds.
- **Day 09 — Eureka Discovery** (`8761`): `eureka-server` running on `8761` with all three services registered and Actuator health indicators enabled. *Shot:* `screenshots/02-eureka-dashboard-8761.jpg`.
- **Day 10 — Feign LoadBalancer** (`8761`, `8081–8083`): OpenFeign declarative client with load-balanced service calls, connect/read timeout configuration, and fallback path.
- **Day 11 — API Gateway** (`8080`): Spring Cloud Gateway routing `/api/students/**`, `/api/courses/**`, and `/api/marks/**` with discovery locator enabled and direct-vs-gateway access comparison.
- **Day 12 — Circuit Breaker** (`8080`, `8081–8083`): Resilience4J on Feign calls (`slidingWindowSize=10`, `failureRateThreshold=50`, `waitDurationInOpenState=10s`) with fallback method and `CLOSED`/`OPEN`/`HALF_OPEN` transition verification.
- **Day 13 — Kafka Events** (`9092`): Topic `student-events` (3 partitions), JSON producer on student registration in `student-service`, idempotent manual-ack consumer in `marks-service`.
- **Day 14 — GenAI Backend Eval**: Committed prompt log, generated test cases, exception triage walkthrough, SQL review, code-review notes, and assembled runnable backend mini-project.

### Phase 3 — React 18 (Create React App) & Node.js (Days 15–23)

- **Day 15 — React Components** (`3000`): Create React App scaffold with `Welcome`, `Header`, `Footer`, `StudentList`, and `StudentDetails`. *Shot:* `screenshots/03-terminal-mvn-and-cra-build.jpg`.
- **Day 16 — JSX Composition** (`3000`): Reusable `StudentCard` composition rendering five student records with stable `key` props.
- **Day 17 — Props & State** (`3000`): Explicit props contract, `useState` counter, marks calculator (total, average, pass/fail), and live search filter.
- **Day 18 — Events, Refs & Lifecycle** (`3000`): `onClick`, `onChange`, `onSubmit` handlers, `useRef` focus and input value reads, and class lifecycle equivalents via `useEffect` with cleanup.
- **Day 19 — Forms (Controlled & Uncontrolled)** (`3000`): Controlled and uncontrolled registration forms with validation rules and submitted summary panel.
- **Day 20 — HOC & Render Props** (`3000`): `withLogger` HOC wrapping `StudentList` and `CourseList`, `DataFetcher` render-props component, and pattern comparison table.
- **Day 21 — Context & Router** (`3000`): React Router (`Home`, `Student`, `Courses`, `About`), `AuthContext`, `ProtectedRoute`, and redirect-on-logout flow.
- **Day 22 — Nested Routing & Node.js** (`3000`, `4100`): Nested routes with `/students/:id` via `useParams`, standalone Node.js `http` server serving student JSON, and buffer/stream/`fs` demos.
- **Day 23 — React Backend Integration** (`3000`, `8080`): Axios instance with interceptors wired to full Spring Boot CRUD, loading/error states, and assembled React mini-project.

### Phase 4 — TypeScript 5 & Angular 17 (`NgModule`) (Days 24–33)

- **Day 24 — TypeScript**: Strict `tsconfig.json`, typed variables/arrays/functions, `Student` class, inheritance, interfaces, and typed collection rendering.
- **Day 25 — Angular CLI** (`4200`): `ng new student-angular-app` using `AppModule` (`NgModule`) with `Header`, `Footer`, `Home`, and `Student` components.
- **Day 26 — Data Binding** (`4200`): Interpolation, property binding, event binding, `ngModel` two-way binding, and student profile page.
- **Day 27 — Directives & Pipes** (`4200`): `@if`/`@for`/`@switch` alongside `*ngIf`/`*ngFor`/`*ngSwitch`, `ngClass`/`ngStyle`, `uppercase`/`lowercase`/`date`/`currency`/`number` pipes, and department filter.
- **Day 28 — Component Communication** (`4200`): `@Input`, `@Output`, `EventEmitter`, reusable `StudentCard`, and parent list coordination.
- **Day 29 — Lifecycle Hooks** (`4200`): Logging all eight Angular lifecycle hooks, `ngOnInit` load, `ngOnChanges` tracking, and `ngOnDestroy` cleanup.
- **Day 30 — Services & DI** (`4200`): `StudentService` (`providedIn: 'root'`) implementing all five CRUD methods injected into feature components.
- **Day 31 — Routing & HttpClient** (`4200`): Routes `/home`, `/students`, `/students/:id`, `/add-student`, `RouterLink`/`RouterOutlet`, and `HttpClient` CRUD with loading/error states.
- **Day 32 — Angular Forms** (`4200`): Template-driven and reactive (`FormBuilder`) forms with `required`, `minLength`, `email`, `pattern`, `min`, `max` validators and inline messages submitting to the backend.
- **Day 33 — Angular Material** (`4200`): `MatToolbar`, `MatSidenav`, `MatTable` with `MatPaginator` and `MatSort`, `MatFormField`, `MatInput`, `MatButton`, and `MatDialog` confirm-delete.

### Phase 5 — Capstone Delivery (Days 34–40)

- **Day 34 — Capstone Architecture**: Module breakdown, service boundaries, ER diagram, endpoint catalogue, and Kafka event catalogue in Mermaid.
- **Day 35 — Capstone Backend** (`8081–8083`): Three Spring Data JPA microservices connected to local MySQL 8 databases (`studentdb`, `coursedb`, `marksdb`).
- **Day 36 — Capstone Security** (`8080`, `8761`, `8081–8083`): Eureka, Gateway, Spring Security with HS256 JWT (15-minute expiry), `ADMIN`/`FACULTY`/`STUDENT` roles, `@PreAuthorize`, and `401` vs `403` verification.
- **Day 37 — Capstone Frontend** (`4200` / `3000`, `8080`): Login, registration, dashboard, course and marks views, and token storage flow.
- **Day 38 — Capstone Kafka & Resilience** (`9092`, `8080`, `8081–8083`): Cross-service Kafka producer/consumer, notification consumer, Resilience4J circuit breakers, and failure drill notes.
- **Day 39 — Capstone Testing**: JUnit + Mockito suites, frontend form tests, Postman collection run, GenAI debug log, and defect log. *Shot:* `screenshots/03-terminal-mvn-and-cra-build.jpg`.
- **Day 40 — Capstone Demo**: 12-step live demonstration script, seeded fake demo accounts, screenshot gallery, and video shot list.

---

## Architecture Overview

```mermaid
flowchart LR
  UI["React 18 (CRA) / Angular 17 (NgModule)"] --> GW["API Gateway :8080"]
  GW --> SS["student-service :8081"]
  GW --> CS["course-service :8082"]
  GW --> MS["marks-service :8083"]
  SS & CS & MS -. register .-> EUR["Eureka Server :8761"]
  SS --> SDB[("MySQL: studentdb")]
  CS --> CDB[("MySQL: coursedb")]
  MS --> MDB[("MySQL: marksdb")]
  SS -- "student-events" --> K["Apache Kafka :9092"]
  K --> MS
```

---

## Quick Verification Checklist (Local Machine)

```bash
# Database setup (MySQL 8 on localhost:3306)
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS studentdb; CREATE DATABASE IF NOT EXISTS coursedb; CREATE DATABASE IF NOT EXISTS marksdb;"

# Spring Boot service test run
./mvnw test

# React (CRA) production build
npm install && npm run build

# Angular 17 (NgModule) build
npm install && ng build
```
