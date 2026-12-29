# Wipro TalentNext — Full Stack Lab Practice Portfolio

Comprehensive, day-wise laboratory documentation covering **Backend (Spring Boot, JPA, Testing, OpenAPI, Microservices, Eureka, Gateway, Resilience4J, Kafka, GenAI)**, **React JS**, **TypeScript & Angular**, and the **End-to-End Capstone Application** — documented cleanly inside this single repository `README.md` with preview screenshots.

> **Note on screenshots:** All images in `screenshots/` are illustrative preview mockups demonstrating the expected UI, API client, database grid, dashboard, and terminal layouts. Replace them with live local captures (`Win+Shift+S` on Windows at `1440x900`, masking personal emails, JWTs, phone numbers, and local paths) when executing each service on your local workstation.

---

## Quick Navigation

- [Architecture & Port Map](#architecture--port-map)
- [Part 1 — Backend Hands-On Lab Exercises](#part-1--backend-hands-on-lab-exercises)
- [Part 2 — React JS Hands-On Lab Exercises](#part-2--react-js-hands-on-lab-exercises)
- [Part 3 — TypeScript & Angular Hands-On Lab Exercises](#part-3--typescript--angular-hands-on-lab-exercises)
- [Part 4 — Capstone Hands-On Lab Exercises](#part-4--capstone-hands-on-lab-exercises)
- [Daily Student Submission Format](#daily-student-submission-format)
- [Daily Practical Evaluation Rubric](#daily-practical-evaluation-rubric)

---

## Architecture & Port Map

```mermaid
flowchart LR
  FE["React 18 (Vite / CRA) :5173 or Angular 17 :4200"] --> GW["API Gateway :8080"]
  GW --> SS["Student Service :8081"]
  GW --> CS["Course Service :8082"]
  GW --> MS["Marks Service :8083"]
  SS & CS & MS -. registers .-> EUR["Eureka Server :8761"]
  SS --> SDB[("MySQL: studentdb")]
  CS --> CDB[("MySQL: coursedb")]
  MS --> MDB[("MySQL: marksdb")]
  SS -- "student-events" --> K["Apache Kafka :9092"]
  K --> MS
```

| Service / Lab | Port | Database / Topic |
| --- | --- | --- |
| Standalone Spring Labs (Day 01–07) | `8090–8096` | In-memory (D01), `studentdb` (D02–D07) |
| Student Service | `8081` | `studentdb` |
| Course Service | `8082` | `coursedb` |
| Marks Service | `8083` | `marksdb` |
| Eureka Discovery Server | `8761` | Service registry |
| Spring Cloud API Gateway | `8080` | `/api/students/**`, `/api/courses/**`, `/api/marks/**` |
| Apache Kafka Broker | `9092` | `student-events` (3 partitions) |
| MySQL 8 | `3306` | Local relational database server |
| React 18 Dev Server | `5173` / `3000` | Node.js `http` JSON demo on `4100` |
| Angular 17 Dev Server | `4200` | Angular CLI (`ng serve -o`) |

---

## Part 1 — Backend Hands-On Lab Exercises

### 1. Spring REST API Fundamentals
**Concepts:** Spring REST, HTTP methods, REST architecture.
- **Exercise 1:** Created a Spring Boot Student Management application with `Student` (`studentId`, `studentName`, `department`, `email`, `marks`) and `StudentController` exposing:
  - `GET /students` (`200 OK`)
  - `GET /students/{id}` (`200 OK` / `404 Not Found`)
  - `POST /students` (`201 Created` + `Location` header)
  - `PUT /students/{id}` (`200 OK` / `404 Not Found`)
  - `DELETE /students/{id}` (`204 No Content` / `404 Not Found`)
- **Exercise 2:** Tested all CRUD endpoints using Postman and verified response codes and headers.

![Postman POST /students returning 201 Created with Location header](screenshots/04-postman-post-201-created.jpg)

### 2. Spring Data JPA and Database Connectivity
- **Exercise 1:** Connected Spring Boot to local MySQL 8 (`CREATE DATABASE studentdb;`), configured `application.properties`, created the `@Entity` `Student` class and `StudentRepository extends JpaRepository<Student, Long>`, implementing `save()`, `findAll()`, `findById()`, and `deleteById()`.
- **Exercise 2:** Added derived query methods: `findByDepartment()`, `findByStudentName()`, and `findByMarksGreaterThan()`.
- **Exercise 3:** Verified inserted and updated records directly inside MySQL.

![MySQL Workbench query grid showing studentdb.students rows](screenshots/05-mysql-studentdb-result-grid.jpg)

### 3. Spring Data JPA Advanced Operations
- **Exercise 1:** Implemented `Pageable` and `Sort` endpoints to display students page by page, sort by `studentName`, sort by `marks`, and filter by `department`.
- **Exercise 2:** Modelled entity relationships:
  - `Student` and `Address` — `@OneToOne`
  - `Department` and `Students` — `@OneToMany`
  - `Students` and `Courses` — `@ManyToMany`
- **Exercise 3:** Authored custom JPQL `@Query` methods (including `JOIN FETCH` to prevent N+1 queries).

### 4. Exception Handling and REST API Validation
- **Exercise 1:** Created custom exceptions: `StudentNotFoundException`, `DuplicateStudentException`, and `InvalidMarksException`.
- **Exercise 2:** Implemented centralised global exception handling via `@ControllerAdvice` and `@ExceptionHandler`, mapping errors to `400`, `404`, and `409` JSON responses.
- **Exercise 3:** Applied `@Valid` with Bean Validation constraints: `@NotBlank` (name cannot be empty), `@Email` (valid email format), and `@Min(0)` / `@Max(100)` (marks range), returning a structured field-error map.

### 5. Spring Testing and Mocking
- **Exercise 1:** Wrote JUnit 5 unit tests for `StudentService`.
- **Exercise 2:** Verified four core scenarios: student creation, student retrieval, student not found, and student deletion.
- **Exercise 3:** Applied Mockito annotations and methods: `@Mock`, `@InjectMocks`, `when()`, `thenReturn()`, and `verify()`.
- **Exercise 4:** Added integration tests for REST endpoints using `@WebMvcTest` and `MockMvc`.

![Terminal output showing Maven unit test success and frontend build status](screenshots/03-terminal-mvn-and-cra-build.jpg)

### 6. API Documentation using OpenAPI
- **Exercise 1:** Integrated `springdoc-openapi` into the Student Management application.
- **Exercise 2:** Documented `GET`, `POST`, `PUT`, and `DELETE` endpoints.
- **Exercise 3:** Added `@Operation` descriptions, request parameter metadata, `@ApiResponse` status codes, and `@Schema` models.
- **Exercise 4:** Opened Swagger UI (`/swagger-ui.html`) and executed live endpoint requests.

![Swagger UI displaying GET /api/students 200 OK and POST /api/students 201 Created](screenshots/01-swagger-get-students-200.jpg)

### 7. Introduction to Microservices
- **Exercise 1:** Built a monolithic Student Management application containing four modules: `Student`, `Course`, `Marks`, and `Department`.
- **Exercise 2:** Mapped cross-module compile-time and database dependencies (`Marks -> Student, Course`; `Student -> Department`).
- **Exercise 3:** Documented monolithic architecture:

```mermaid
flowchart TB
  Client["Client / Postman"] --> App["Single Spring Boot Monolith :8096"]
  subgraph App
    S["Student Module"]
    C["Course Module"]
    M["Marks Module"]
    D["Department Module"]
  end
  App --> DB[("Single Shared MySQL DB")]
```

- **Exercise 4:** Comparison summary:

| Dimension | Monolithic Architecture | Microservices Architecture |
| --- | --- | --- |
| Deployment | Single deployable JAR | Independent per-service JARs |
| Database | Shared schema | Database/schema per service |
| Scaling | Entire application scales together | Individual hot services scale independently |
| Fault Isolation | One crash can impact all modules | Circuit breakers contain failures |
| Operational Complexity | Low initially | Higher (discovery, gateway, tracing) |

### 8. Convert Monolith into Microservices
- **Exercise 1:** Created three independent Spring Boot applications: `student-service` (`8081`), `course-service` (`8082`), and `marks-service` (`8083`).
- **Exercise 2:** Implemented dedicated REST controllers and service classes in each project.
- **Exercise 3:** Configured separate schemas: `studentdb`, `coursedb`, and `marksdb`.
- **Exercise 4:** Tested each microservice independently using Postman.

### 9. Netflix OSS and Spring Cloud
- **Exercise 1:** Created the Eureka Discovery Server (`8761`).
- **Exercise 2–4:** Registered `student-service`, `course-service`, and `marks-service` with Eureka.
- **Exercise 5:** Verified all three registered instances (`UP`) on the Eureka dashboard.
- **Exercise 6:** Implemented inter-service calls using Spring Cloud LoadBalancer and OpenFeign.

![Eureka Server dashboard showing STUDENT-SERVICE, COURSE-SERVICE, and MARKS-SERVICE registered UP](screenshots/02-eureka-dashboard-8761.jpg)

### 10. Spring Cloud Gateway
- **Exercise 1:** Created the Spring Cloud API Gateway application (`8080`).
- **Exercise 2:** Configured routes:
  - `/api/students/**` -> `lb://STUDENT-SERVICE`
  - `/api/courses/**` -> `lb://COURSE-SERVICE`
  - `/api/marks/**` -> `lb://MARKS-SERVICE`
- **Exercise 3:** Routed all client requests through `http://localhost:8080`.
- **Exercise 4:** Verified service discovery-based routing via Eureka service IDs.
- **Exercise 5:** Direct access (`localhost:8081/students`) exposes internal ports and lacks unified cross-cutting filters; Gateway access (`localhost:8080/api/students`) centralises routing, CORS, auth, and load balancing.

### 11. Circuit Breaker using Resilience4J
- **Exercise 1:** Integrated Resilience4J into `student-service`.
- **Exercise 2:** Configured circuit breaker sliding window (`10`), failure rate threshold (`50%`), wait duration in open state (`10s`), and fallback method.
- **Exercise 3:** Simulated `course-service` downtime by stopping port `8082`.
- **Exercise 4:** Verified graceful fallback response without cascading `500` errors.
- **Exercise 5:** Observed all three circuit breaker states: `CLOSED`, `OPEN`, and `HALF_OPEN`.

### 12. Event-Driven Microservices using Apache Kafka
- **Exercise 1–2:** Started Kafka broker (`localhost:9092`) and created topic `student-events` (3 partitions).
- **Exercise 3–4:** Built a Kafka Producer emitting JSON student registration events.
- **Exercise 5–6:** Built a Kafka Consumer receiving, acknowledging, and logging events.
- **Exercise 7:** Connected the end-to-end flow: `Student Registration -> Kafka Producer -> student-events topic -> Kafka Consumer -> Marks Service`.

![Split terminal showing Kafka producer events and marks-service consumer with Resilience4J state transitions](screenshots/06-kafka-resilience4j-logs.jpg)

### 13. GenAI and Backend Evaluation
- **Exercise 1:** Used GenAI to generate happy-path and edge-case REST API test cases (empty name, invalid email, marks `101`, missing ID).
- **Exercise 2:** Diagnosed Spring Boot exceptions (`DataIntegrityViolationException`, `HttpMessageNotReadableException`, Eureka registration timeout) with step-by-step debugging checklists.
- **Exercise 3:** Generated and manually verified SQL queries (joins, pagination offsets, department aggregations) against `studentdb`.
- **Exercise 4:** Conducted a GenAI code review on `StudentService` identifying constructor injection, defensive null checks, and transactional boundaries.
- **Exercise 5:** Assembled the **Backend Mini Project**: Student Registration Service, Course Management Service, Marks Management Service, Eureka Server, API Gateway, Resilience4J, Kafka integration, MySQL 8, Swagger OpenAPI, JUnit/Mockito tests, Postman collection, SQL scripts, and architecture diagram.

---

## Part 2 — React JS Hands-On Lab Exercises

### 1. Introduction to React and Project Setup
- **Exercise 1:** Installed Node.js and npm.
- **Exercise 2:** Noted Create React App structure (deprecated for new apps) and scaffolded using Vite:
  ```bash
  npm create vite@latest student-react-app -- --template react
  cd student-react-app
  npm install
  npm run dev
  ```
- **Exercise 3:** Reviewed `package.json`, `src/`, `public/`, `App.jsx`, and `main.jsx`.
- **Exercise 4:** Built the `Welcome` component displaying student details.

### 2. React Components and JSX
- **Exercise 1–2:** Created `Header`, `Footer`, `StudentList`, and `StudentDetails` components and composed them inside `App.jsx`.
- **Exercise 3–4:** Built reusable `StudentCard` components rendering 5 student records via component composition and stable `key` props.

### 3. React Props and State
- **Exercise 1:** Passed `studentId`, `studentName`, `department`, and `marks` into `StudentCard` via props.
- **Exercise 2:** Built a counter using `useState`.
- **Exercise 3:** Built a marks calculator computing **Total**, **Average**, and **Pass / Fail** status dynamically.
- **Exercise 4:** Implemented live student search filtering using component state.

![React Student Management app showing navigation, search filter, marks calculator, and StudentCard grid](screenshots/07-react-student-dashboard.jpg)

### 4. React Events, Refs and Lifecycle
- **Exercise 1:** Implemented `onClick`, `onChange`, and `onSubmit` event handlers.
- **Exercise 2:** Used `useRef` to focus inputs, read values directly, and inspect DOM node properties.
- **Exercise 3–4:** Mapped class lifecycle methods (`componentDidMount`, `componentDidUpdate`, `componentWillUnmount`) to `useEffect` hooks with dependency arrays and cleanup functions.

### 5. Composable Components and Form Handling
- **Exercise 1:** Built a reusable Student Registration Form (`Student Name`, `Roll Number`, `Email`, `Department`, `Gender`).
- **Exercise 2–3:** Implemented both controlled (state-bound) and uncontrolled (`useRef`) form variants.
- **Exercise 4–5:** Added validation for required fields, valid email format, and roll number pattern, displaying submitted student details on success.

### 6. Higher Order Components and Render Props
- **Exercise 1–2:** Created the `withLogger` Higher Order Component wrapping both `StudentList` and `CourseList`.
- **Exercise 3:** Implemented a render-props `DataFetcher` component sharing loading/data state.
- **Exercise 4:** Pattern comparison:

| Pattern | Mechanism | Strength | Trade-off |
| --- | --- | --- | --- |
| Normal Component | Direct JSX props | Simplest readability | Limited cross-cutting reuse |
| HOC (`withLogger`) | Function wrapping a component | Clean injection of logging/guards | Wrapper nesting and prop collisions |
| Render Props | Function passed as prop/child | Explicit dynamic data flow | Deeper JSX indentation |

### 7. Context API and React Router
- **Exercise 1–2:** Built `Home`, `Student`, `Courses`, and `About` pages navigated with React Router.
- **Exercise 3–5:** Implemented `AuthContext` via Context API and wrapped the Student Dashboard inside `ProtectedRoute` redirecting unauthenticated users.

### 8. Routing Transitions and NodeJS
- **Exercise 1–3:** Implemented nested routing, dynamic `/students/:id` routing via `useParams`, and page navigation links.
- **Exercise 4–6:** Built a standalone Node.js `http` server returning student JSON alongside exercises demonstrating Node modules, npm, Buffers, Streams, and the `fs` module.

### 9. ReactJS Evaluation and Backend Integration
- **Exercise 1:** Connected the React frontend to Spring Boot REST APIs using Axios/Fetch.
- **Exercise 2:** Completed Student Registration, List, Update, Delete, and Search workflows.
- **Exercise 3:** Added explicit loading indicators and error messages for failed API calls.
- **Exercise 4:** Completed the assembled React Student Management mini-project.

---

## Part 3 — TypeScript & Angular Hands-On Lab Exercises

### 1. TypeScript Fundamentals
- **Exercise 1:** Installed TypeScript (`tsc`).
- **Exercise 2:** Practised typed variables, primitive/object types, arrays, functions, loops, and conditionals.
- **Exercise 3–6:** Created the `Student` class (properties, constructor, methods), demonstrated inheritance and interfaces, and iterated over a typed `Student[]` collection.

### 2. Angular Overview and Angular CLI
- **Exercise 1–2:** Installed Node.js and Angular CLI (`npm install -g @angular/cli`), scaffolded `student-angular-app` (`ng new student-angular-app`), and launched `ng serve -o`.
- **Exercise 3:** Reviewed `src/`, `app/`, `assets/`, `angular.json`, `package.json`, and `main.ts`.
- **Exercise 4:** Generated `Header`, `Footer`, `Home`, and `Student` components.

### 3. Angular Components and Data Binding
- **Exercise 1–6:** Built `StudentComponent` and a Student Profile page demonstrating interpolation (`{{ }}`), property binding (`[src]`, `[disabled]`), event binding (`(click)`), and two-way binding (`[(ngModel)]`).

### 4. Angular Directives and Pipes
- **Exercise 1–2:** Implemented modern control flow (`@if`, `@for`, `@switch`) alongside traditional structural directives (`*ngIf`, `*ngFor`, `*ngSwitch`).
- **Exercise 3:** Applied attribute directives `ngClass` and `ngStyle`.
- **Exercise 4–5:** Used `UpperCasePipe`, `LowerCasePipe`, `DatePipe`, `CurrencyPipe`, and `DecimalPipe`, and added department filtering to the Student List.

### 5. Nested Components and Component Communication
- **Exercise 1–5:** Built `ParentComponent`, `ChildComponent`, and reusable `StudentCard` exchanging data down via `@Input()` and upward selection events via `@Output()` + `EventEmitter`.

### 6. Angular Lifecycle Methods
- **Exercise 1–5:** Observed all eight Angular lifecycle hooks via `console.log()` (`ngOnChanges`, `ngOnInit`, `ngDoCheck`, `ngAfterContentInit`, `ngAfterContentChecked`, `ngAfterViewInit`, `ngAfterViewChecked`, `ngOnDestroy`), loading student records in `ngOnInit`, tracking input changes in `ngOnChanges`, and performing teardown cleanup in `ngOnDestroy`.

### 7. Angular Services and Dependency Injection
- **Exercise 1–5:** Created `StudentService` (`providedIn: 'root'`), moved data management out of `StudentComponent`, injected the service via DI, and implemented `getStudents()`, `getStudentById()`, `addStudent()`, `updateStudent()`, and `deleteStudent()`.

### 8. Angular Routing and REST API Integration
- **Exercise 1–3:** Defined `/home`, `/students`, `/students/:id`, and `/add-student` routes using `RouterLink`, `RouterOutlet`, and dynamic route parameters.
- **Exercise 4–6:** Connected Angular `HttpClient` to Spring Boot REST APIs backed by MySQL, displaying loading states and error messages.

### 9. Angular Forms
- **Exercise 1–5:** Built Student Registration forms using both Template-Driven and Reactive Forms (`FormBuilder`) with `Required`, `MinLength`, `Email`, `Pattern`, `Min`, and `Max` validators, inline validation messages, and POST submission to the Spring Boot API.

### 10. Angular Material and Angular Evaluation
- **Exercise 1–5:** Installed Angular Material and built the Student Management Dashboard integrating `MatToolbar`, `MatSidenav`, `MatTable`, `MatPaginator`, `MatSort`, `MatFormField`, `MatInput`, `MatButton`, and `MatDialog` wired to full CRUD REST APIs.

![Angular Material Student Management Dashboard with MatToolbar, MatSidenav, MatTable, sorting, filter, and MatPaginator](screenshots/08-angular-material-table.jpg)

---

## Part 4 — Capstone Hands-On Lab Exercises

### 1. Capstone Project Setup and Architecture
- **Exercise 1–5:** Selected the Student Management Microservices Capstone, drafted the architecture and data boundaries (`frontend/`, `student-service/`, `course-service/`, `marks-service/`, `api-gateway/`, `eureka-server/`, `database/`, `documentation/`), catalogued REST endpoints and Kafka events, and initialised the GitHub repository.

### 2. Backend Microservices Development
- **Exercise 1–7:** Implemented `student-service`, `course-service`, and `marks-service` with Spring Data JPA, MySQL 8 schemas, REST APIs, and complete Postman test coverage.

### 3. Microservices Communication and Security
- **Exercise 1–7:** Registered services with Eureka, exposed all routes through Spring Cloud Gateway, implemented inter-service communication, secured APIs with Spring Security + JWT (HS256, 15-minute expiry), enforced role-based authorization (`Admin`, `Faculty`, `Student`), and verified both `401 Unauthorized` and `403 Forbidden` responses.

### 4. Frontend Development (Angular or React)
- **Exercise 1–7:** Built Login, Student Registration, Student Dashboard, Course Management, and Marks Management pages integrated with Gateway REST APIs and secure JWT storage/attachment on requests.

### 5. Kafka Integration and Advanced Features
- **Exercise 1–6:** Wired Kafka producer/consumer for student registration events, added a notification consumer, configured Resilience4J circuit breakers across service calls, and ran a failure drill verifying fallback behaviour with a microservice offline.

### 6. Testing, Debugging and GenAI
- **Exercise 1–6:** Executed JUnit and Mockito suites, frontend form validation tests, full REST API verification, integration debugging, and GenAI-assisted explanations, debugging notes, test generation, API documentation, and code review.

### 7. Final Capstone Demonstration Checklist (12 Steps)
1. Project introduction
2. Problem statement
3. Architecture diagram
4. Database design
5. Frontend application
6. Backend REST APIs
7. Microservices communication
8. JWT authentication
9. Kafka integration
10. Circuit breaker
11. GitHub repository
12. Testing and documentation

**Final Submission Package:** Complete source code, GitHub repository URL, database SQL scripts, Postman collection, architecture diagram, project documentation, screenshots, and live/recorded demonstration.

---

## Daily Student Submission Format

```text
WTN-FullStack-Practice/
├── Day-01-Spring-REST/
│   ├── src/
│   ├── screenshots/
│   └── README.md
├── Day-02-Spring-Data-JPA/
├── Day-03-JPA-Advanced/
├── Day-04-Exception-Handling/
├── Day-05-Spring-Testing/
├── Day-15-React-Components/
├── Day-24-TypeScript/
├── Day-25-Angular-CLI/
└── Capstone-Project/
```

---

## Daily Practical Evaluation Rubric

| Evaluation Criteria | Marks |
| --- | ---: |
| Program implementation | 4 |
| Successful execution | 2 |
| Output and screenshots | 1 |
| Understanding and explanation | 2 |
| GitHub submission | 1 |
| **Total** | **10** |
