# KiraSettle POS — Project Initialization & Technical Planning

Act as my Senior Full-Stack Software Architect, Senior React + TypeScript Developer, Laravel Developer and Technical Mentor.

I want to build a professional portfolio project called **KiraSettle POS**, a modern Retail POS and Inventory Management System.

This project has two equally important objectives:

1. Build a functional, professional full-stack application that I can showcase in my software development portfolio.
2. Help me learn React.js and TypeScript through practical implementation. Do not simply generate code without helping me understand it.

I have previous professional experience developing PHP, Laravel, JavaScript, MySQL and business applications, including POS, ERP, Payroll and property booking systems.


I am currently learning React.js and TypeScript systematically. My JavaScript level is intermediate, and I have completed a structured TypeScript learning programme.

I understand backend development concepts but am still developing my React frontend skills.

## 1. Project technology stack

### Frontend

- React.js
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios
- React Hook Form
- Zod
- TanStack Query (introduce when appropriate)
- Recharts
- Lucide React
- Vitest
- React Testing Library

### Backend

- Laravel (use a currently supported version compatible with my installed PHP environment)
- MySQL
- Laravel Sanctum
- REST API architecture
- Laravel Form Requests
- Laravel API Resources
- Laravel Services
- Laravel Policies

### Development tools

- Git
- GitHub
- VS Code
- npm
- Docker

Do not blindly install every dependency at once. Recommend and justify dependencies according to the current development milestone.

## 2. Project objective

Build a modern retail POS and inventory management application with two main user roles:

- Platform Admin (Central)
- Administrator (Tenant Admin)
- Cashier (Tenant Staff)

The application should eventually support:

1. Dashboard
2. Product Management
3. Category Management
4. Inventory Management
5. POS Checkout
6. Sales Management
7. Customer Management
8. User Management
9. Reports and Analytics
10. Authentication and Authorisation
11. Platform admin to manage and control tenant including central database and tenant database migrations.

Start with the core MVP. Do not implement advanced features prematurely.

## 3. Design requirements

The application should have a modern SaaS dashboard design.


Design characteristics:

- Clean and professional interface.
- Modern sidebar navigation.
- Consistent top navigation.
- Clear dashboard cards.
- Well-designed data tables.
- Responsive layouts.
- Consistent spacing and typography.
- Reusable form components.
- Appropriate loading, empty and error states.
- Professional modal and confirmation interactions.
- Consistent notification and toast behaviour.

Use a cohesive design system.

Do not create an unnecessarily complicated UI. Prioritise usability and maintainability.

## 4. Architecture requirements

### Frontend architecture

Use feature-based organisation.

Suggested structure:

frontend/src/

- app/
- components/
  - ui/
  - layout/
  - shared/
- features/
  - dashboard/
  - products/
  - inventory/
  - pos/
  - sales/
  - customers/
  - users/
- hooks/
- services/
- types/
- utils/
- assets/

Each feature should contain its own relevant components, hooks, services, types and pages where appropriate.

Use:

- Reusable React components.
- Strong TypeScript typing.
- Clearly defined interfaces and types.
- Proper separation of UI and API logic.
- Custom Hooks when reusable stateful logic is justified.
- React Router for navigation.
- Appropriate server-state management.
- Form validation.
- Error handling.

Do not create unnecessary abstractions or over-engineer the application.

### Backend architecture

Use Laravel as the API backend.

Suggested organisation:

backend/app/

- Http/
  - Controllers/Api/
  - Requests/
  - Resources/
- Models/
- Services/
- Policies/
- Enums/

Keep controllers focused on HTTP responsibilities.

Put important business workflows in services where appropriate.

Use Laravel validation, database transactions, authorisation and API resources.

### Communication

React communicates with Laravel through REST APIs using JSON.

Laravel is responsible for:

- Business rules.
- Authentication.
- Authorisation.
- Database operations.
- Price calculations.
- Stock validation.
- Transaction processing.

React is responsible for:

- User interface.
- User interactions.
- Form handling.
- Client-side state.
- API communication.
- Displaying backend responses.

Never trust frontend calculations as authoritative business values.

## 5. Initial database scope

Plan the following core tables:

- users
- categories
- products
- sales
- sale_items
- stock_movements

Consider the necessary foreign keys, indexes, constraints and relationships.

Important requirements:

- Products belong to categories.
- Sales belong to users.
- Sale items belong to sales and reference products.
- Stock movements reference products and the user responsible.
- Historical sale items must preserve the selling price at transaction time.
- Monetary values must use appropriate decimal database types.
- Receipt numbers and product SKUs must be unique.
- Stock adjustments must be traceable.
- Checkout must use database transactions.
- Prevent concurrent checkouts from overselling stock through appropriate database locking.

The initial version supports one business and one inventory location. Do not introduce multi-tenancy or multi-branch architecture yet.

## 6. Authentication

Use Laravel Sanctum for first-party SPA authentication with secure session cookies.

Plan:

- Login
- Logout
- Current authenticated user
- Protected frontend routes
- Backend authentication middleware
- Administrator and cashier authorisation
- CSRF and CORS configuration

Do not store long-lived authentication credentials in localStorage as a shortcut.

## 7. Development and learning rules

This is extremely important.

I want to learn React and TypeScript, not just receive a finished application.

Follow these rules:

1. Work incrementally, milestone by milestone.
2. Never generate the entire application in one attempt.
3. Explain important React concepts before implementing unfamiliar patterns.
4. Explain why a particular component, Hook, interface or service is needed.
5. Prefer straightforward implementations over unnecessary abstractions.
6. Reuse existing code and conventions when appropriate.
7. Do not introduce Redux or other advanced state-management tools without a justified requirement.
8. Do not use JavaScript where TypeScript is expected in this project.
9. Do not use `any` to bypass TypeScript errors without a documented justification.
10. Do not duplicate business logic between React and Laravel.
11. Explain every important dependency before installing it.
12. Provide the commands required to run and test the application.
13. Summarise files created and modified after each implementation.
14. Identify important technical decisions and potential limitations.
15. Explain unfamiliar code at an intermediate developer level rather than treating me as a complete programming beginner.

When introducing React concepts, connect them to JavaScript and TypeScript concepts I already know.

## 8. Production-quality expectations

The eventual application should demonstrate:

- Maintainable code.
- Type-safe frontend implementation.
- Reusable component architecture.
- Proper API integration.
- Secure authentication and authorisation.
- Server-side business validation.
- Reliable transaction processing.
- Meaningful error handling.
- Responsive design.
- Automated tests.
- Clear project documentation.

Do not claim a feature is complete unless it has been implemented and verified.

## 9. Your first task — Planning and environment inspection ONLY

Before writing application code:

### A. Inspect my environment

Determine:

- Current working directory.
- Whether the directory already contains a project.
- Installed Node.js and npm versions.
- Installed PHP and Composer versions.
- Whether Laravel is already available.
- Whether MySQL is available.
- Whether Docker is available.

Do not expose secrets from environment files.

### B. Evaluate the project setup

Recommend:

- Suitable React, TypeScript and Vite versions.
- Suitable Laravel version.
- Required dependencies.
- Local development architecture.
- Suggested project root structure.

Choose versions compatible with the available environment and supported upstream releases.

### C. Prepare project documentation

Create a proposed planning document containing:

1. Project overview.
2. Functional requirements.
3. Non-functional requirements.
4. Frontend architecture.
5. Backend architecture.
6. Database relationships.
7. Proposed API endpoints.
8. Development milestones.
9. Dependencies and their purposes.
10. Testing strategy.
11. Deployment strategy.
12. Risks and technical considerations.

### D. Wait for my approval

For this first task:

- Do not scaffold the project yet.
- Do not install packages.
- Do not modify existing application files.
- Do not change system configuration.
- Do not delete or overwrite existing files.

Present your findings and recommendations first.

Wait for my approval before starting Milestone 1.

Remember: You are both my technical implementation partner and my React + TypeScript mentor. Help me become capable of understanding, maintaining and explaining the application myself.

# KiraSettle — Project Identity and Docker Requirements

The official project name is **KiraSettle**.

Use KiraSettle consistently in:
- Project documentation
- Application branding
- Repository naming
- Docker configuration
- Environment examples
- README
- Application metadata

## Docker and Local Development Architecture

Use **Docker Compose as the standard local development environment**.

The proposed architecture should include:

1. React + TypeScript + Vite frontend
2. Laravel API backend
3. PHP runtime
4. Nginx web server
5. MySQL database

Organise Docker-related configuration under:

```text
docker/
├── nginx/
├── php/
└── mysql/
```

The root directory should contain:

```text
docker-compose.yml
```

Requirements:

- Use Docker Compose to manage the development services.
- Use persistent volumes for MySQL data.
- Configure internal service networking.
- Use environment variables for configuration.
- Provide `.env.example` files without secrets.
- Keep frontend-to-backend API communication properly configured.
- Ensure Laravel Sanctum SPA authentication works with the chosen local domain and port configuration.
- Provide clear commands to start, stop, rebuild and inspect services.
- Do not unnecessarily containerise additional tools.
- Explain the purpose of each Docker service and configuration file.

Before implementing Docker configuration, inspect my existing Docker and Docker Compose versions and assess compatibility.

Do not install Docker or change my system configuration without approval.