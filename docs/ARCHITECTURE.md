# Navig8 EFac: Software Architecture Diagrams

Client-server, three-tier, MVVM frontend, layered backend. Diagrams are Mermaid; they render on GitHub, GitLab, VS Code (Mermaid extension) and https://mermaid.live.

## How the Property Schema Generator fits

The generator is a separate FastAPI + MongoDB service (React/Vite UI, MCP server at `/mcp`). The admin designs an asset model there: AI generates a JSON schema, the admin revises it, an approver approves it. The main system never writes to the generator. It pulls approved schemas through a `SchemaGeneratorGateway` (`GET /api/v1/schemas`, `GET /api/v1/schemas/{id}/export`), maps the JSON Schema into an `AssetTypeDraft` (properties become `AttributeDefinition`s), lets the admin add main-system settings (searchable, tags, services, bookable), and registers it as an `AssetType` in PostgreSQL. The source schema id and version are stored on the `AssetType` for traceability.

Assumptions to verify against your code:
- The exported schema is standard JSON Schema (`properties`, `required`, `type`, `enum`, `description`). Adjust `JsonSchemaMapper` if it is custom.
- Diagram 06 is inferred from the README's folder layout (`api`, `services`, `providers`, `models`, `security`); class names are illustrative.
- The main backend needs service-to-service credentials for the generator (it uses JWT login). Use a dedicated service account, not `admin`/`adminpass`, and change the default `SECRET_KEY` in production.

## Architecture overview (client-server, three-tier, with Schema Generator)

```mermaid
flowchart TB
  subgraph T1["Tier 1: Presentation (client, MVVM)"]
    direction LR
    V["View<br/>React: public and admin portal"] --> VM["ViewModel<br/>State and commands"] --> M["Model<br/>API clients, DTOs"]
  end
  subgraph T2["Tier 2: Application (main server, layered)"]
    direction LR
    API["API layer<br/>Routers, DTOs"] --> SVC["Service layer<br/>Use cases, schema import"] --> DOM["Domain layer<br/>Entities, rules"] --> DA["Data access<br/>Repositories, gateways"]
    XC["Cross-cutting: auth, validation, logging, error handling"]
  end
  subgraph T3["Tier 3: Data"]
    direction LR
    PG[("PostgreSQL<br/>Assets, types, bookings, users")]
    EXT["External systems<br/>Library, gym, auditorium"]
  end
  subgraph SG["Property Schema Generator (separate service)"]
    direction LR
    SGAPI["FastAPI<br/>generate, revise, approve"] --> LLM["AI provider<br/>OpenRouter via LiteLLM"]
    SGAPI --> MG[("MongoDB<br/>Proposals and approved schemas")]
    MCP["MCP server<br/>/mcp tools"] --> SGAPI
  end
  M -- "HTTPS, REST/JSON" --> API
  DA -- "SQL, HTTP adapters" --> T3
  DA -- "REST: list and export approved schemas" --> SGAPI
```

## Frontend: MVVM class diagram (with schema import)

```mermaid
classDiagram
direction LR
class AssetSearchPage {
  <<View>>
  +render()
  +onQueryChange(text)
  +onBookClick(assetId)
}
class BookingFormPage {
  <<View>>
  +render()
  +onSubmit()
}
class SchemaImportPage {
  <<View, admin only>>
  +render()
  +onSchemaSelect(id)
  +onMappingEdit(field)
  +onConfirmImport()
}
class AssetSearchViewModel {
  <<ViewModel>>
  +query
  +filters
  +results
  +isLoading
  +search()
  +selectAsset(id)
}
class BookingViewModel {
  <<ViewModel>>
  +asset
  +timeSlot
  +errors
  +validate()
  +submitRequest()
}
class SchemaImportViewModel {
  <<ViewModel>>
  +approvedSchemas
  +selectedSchema
  +draftAssetType
  +mappingErrors
  +loadApproved()
  +previewMapping()
  +confirmImport()
}
class AssetApiClient {
  <<Model>>
  +searchAssets(query)
  +getAssetType(id)
}
class BookingApiClient {
  <<Model>>
  +checkAvailability()
  +createBooking(dto)
}
class SchemaImportApiClient {
  <<Model>>
  +listApprovedSchemas()
  +previewImport(schemaId)
  +importSchema(dto)
}
class AssetDto {
  <<Model>>
  +id
  +name
  +attributes
  +tags
}
class AssetTypeDraftDto {
  <<Model>>
  +code
  +name
  +attributes
  +sourceSchemaId
}
AssetSearchPage ..> AssetSearchViewModel : binds to
BookingFormPage ..> BookingViewModel : binds to
SchemaImportPage ..> SchemaImportViewModel : binds to
AssetSearchViewModel ..> AssetSearchPage : state change notifies
BookingViewModel ..> BookingFormPage : state change notifies
SchemaImportViewModel ..> SchemaImportPage : state change notifies
AssetSearchViewModel --> AssetApiClient : uses
BookingViewModel --> BookingApiClient : uses
SchemaImportViewModel --> SchemaImportApiClient : uses
AssetApiClient ..> AssetDto : returns
BookingViewModel --> AssetDto : holds
SchemaImportApiClient ..> AssetTypeDraftDto : returns
SchemaImportViewModel --> AssetTypeDraftDto : holds
```

## Backend: layered class diagram (with schema import)

```mermaid
classDiagram
direction TB
namespace ApiLayer {
  class AssetRouter {
    +GET assets
    +POST assets
  }
  class BookingRouter {
    +POST bookings
    +PATCH bookings_id_decision
  }
  class SchemaImportRouter {
    +GET schema-sources
    +GET schema-sources_id_preview
    +POST asset-types_import
  }
  class AuthDependency {
    +currentUser()
    +requireRole(role)
  }
}
namespace ServiceLayer {
  class AssetService {
    +register(dto)
    +search(query, tags)
  }
  class BookingService {
    +request(dto, user)
    +decide(id, decision)
  }
  class SchemaImportService {
    +listApproved()
    +preview(schemaId)
    +importType(draft, admin)
  }
  class ReportService {
    +utilization(range)
  }
}
namespace DomainLayer {
  class Asset
  class AssetType
  class Booking
  class AssetTypeDraft
  class AssetTypeRegistry {
    +validate(type, attributes)
    +register(draft)
  }
  class JsonSchemaMapper {
    +toDraft(jsonSchema)
  }
  class AssetRepository {
    <<interface>>
  }
  class AssetTypeRepository {
    <<interface>>
  }
  class BookingRepository {
    <<interface>>
  }
  class SchemaGeneratorGateway {
    <<interface>>
    +listApproved()
    +exportSchema(id)
  }
  class ExternalSystemGateway {
    <<interface>>
    +requestAccess()
  }
}
namespace InfrastructureLayer {
  class SqlAssetRepository
  class SqlAssetTypeRepository
  class SqlBookingRepository
  class AuditLogStore
  class HttpSchemaGeneratorGateway
  class GymGateway
  class AuditoriumGateway
  class LibraryGateway
}
AssetRouter ..> AssetService
BookingRouter ..> BookingService
SchemaImportRouter ..> SchemaImportService
AssetRouter ..> AuthDependency
SchemaImportRouter ..> AuthDependency
AssetService ..> AssetTypeRegistry
AssetService ..> AssetRepository
BookingService ..> BookingRepository
BookingService ..> ExternalSystemGateway
ReportService ..> BookingRepository
SchemaImportService ..> SchemaGeneratorGateway
SchemaImportService ..> JsonSchemaMapper
SchemaImportService ..> AssetTypeRegistry
AssetTypeRegistry ..> AssetTypeRepository
JsonSchemaMapper ..> AssetTypeDraft
AssetService ..> Asset
BookingService ..> Booking
Asset --> AssetType
SqlAssetRepository ..|> AssetRepository
SqlAssetTypeRepository ..|> AssetTypeRepository
SqlBookingRepository ..|> BookingRepository
HttpSchemaGeneratorGateway ..|> SchemaGeneratorGateway
GymGateway ..|> ExternalSystemGateway
AuditoriumGateway ..|> ExternalSystemGateway
LibraryGateway ..|> ExternalSystemGateway
```

## Domain model: asset types, assets, bookings, import traceability

```mermaid
classDiagram
direction LR
class AssetType {
  +id
  +code
  +name
  +version
  +bookable
  +status
  +sourceSchemaId
  +sourceSchemaVersion
  +jsonSchemaSnapshot
}
class AttributeDefinition {
  +key
  +label
  +dataType
  +required
  +searchable
  +unit
  +enumValues
}
class ServiceOffering {
  +id
  +name
  +description
}
class Asset {
  +id
  +name
  +status
  +attributes JSONB
  +validate()
}
class Tag {
  +id
  +label
}
class Location {
  +id
  +name
  +kind
  +parentId
}
class Booking {
  +id
  +startAt
  +endAt
  +purpose
  +status
  +approve()
  +negotiate()
  +cancel()
}
class User {
  +id
  +email
  +userType
}
class Role {
  <<enumeration>>
  Student
  Lecturer
  NonAcademic
  Outsider
  Admin
}
class MaintenanceRecord {
  +id
  +type
  +dueDate
  +doneAt
}
class SchemaImportLog {
  +id
  +sourceSchemaId
  +importedBy
  +importedAt
  +mappingNotes
}
AssetType "1" *-- "many" AttributeDefinition : defines
AssetType "1" *-- "many" ServiceOffering : offers
AssetType "1" --> "0..1" SchemaImportLog : created by
Asset "many" --> "1" AssetType : instance of
Asset "many" o-- "many" Tag : tagged with
Asset "many" --> "1" Location : located in
Location "1" o-- "many" Location : contains
Booking "many" --> "1" Asset : reserves
Booking "many" --> "1" User : requested by
User "many" --> "many" Role : has
Asset "1" *-- "many" MaintenanceRecord : history
```

## Sequence: booking request and admin decision

```mermaid
sequenceDiagram
autonumber
actor U as User
participant V as BookingFormPage
participant VM as BookingViewModel
participant R as BookingRouter
participant S as BookingService
participant AR as AssetRepository
participant BR as BookingRepository
actor A as Admin
U->>V: pick asset and time slot
V->>VM: onSubmit()
VM->>VM: validate()
VM->>R: POST /bookings
R->>S: request(dto, user)
S->>AR: get(assetId)
AR-->>S: Asset
S->>BR: findOverlapping(assetId, slot)
BR-->>S: none
S->>BR: save(Booking status=PENDING)
S-->>R: BookingDto
R-->>VM: 201 Created
VM-->>V: state: submitted
A->>R: PATCH /bookings/id/decision
R->>S: decide(id, approve or negotiate)
S->>BR: update(status)
S-->>U: notification of decision
```

## Property Schema Generator: internal structure

```mermaid
classDiagram
direction TB
namespace GeneratorApi {
  class AuthRouter {
    +POST auth_token
    +GET auth_me
  }
  class GenerateRouter {
    +POST generate
  }
  class ProposalRouter {
    +GET proposals
    +PUT proposals_id
    +POST revise
    +POST approve
    +POST reject
  }
  class SchemaRouter {
    +GET schemas
    +GET schemas_id_export
    +GET dashboard_stats
  }
  class McpServer {
    +generate_property_schema
    +revise_property_schema
    +get_approved_schema
    +export_schema_json
  }
}
namespace GeneratorServices {
  class SchemaGenerationService {
    +generate(propertyName)
    +revise(id, instructions)
  }
  class ProposalService {
    +list()
    +update(id, fields)
  }
  class ApprovalService {
    +approve(id, user)
    +reject(id, user)
  }
}
namespace GeneratorProviders {
  class AIProvider {
    <<interface>>
    +complete(prompt)
  }
  class AIProviderFactory
  class OpenRouterProvider
}
namespace GeneratorSecurity {
  class PermissionPolicy {
    <<User, Approver, Admin>>
  }
}
namespace GeneratorData {
  class ProposalCollection
  class ApprovedSchemaCollection
}
GenerateRouter ..> SchemaGenerationService
ProposalRouter ..> SchemaGenerationService
ProposalRouter ..> ProposalService
ProposalRouter ..> ApprovalService
SchemaRouter ..> ProposalService
McpServer ..> SchemaGenerationService
McpServer ..> SchemaRouter
SchemaGenerationService ..> AIProviderFactory
AIProviderFactory ..> AIProvider
OpenRouterProvider ..|> AIProvider
ProposalService ..> ProposalCollection
ApprovalService ..> ProposalCollection
ApprovalService ..> ApprovedSchemaCollection
ProposalRouter ..> PermissionPolicy
AuthRouter ..> PermissionPolicy
```

## Sequence: design a model in the generator, then import it as an asset type

```mermaid
sequenceDiagram
autonumber
actor A as Admin
participant G as Schema Generator (UI and API)
participant V as SchemaImportPage
participant VM as SchemaImportViewModel
participant R as SchemaImportRouter
participant S as SchemaImportService
participant GW as SchemaGeneratorGateway
participant MAP as JsonSchemaMapper
participant REG as AssetTypeRegistry
participant TR as AssetTypeRepository
Note over A,G: Design phase in the generator
A->>G: generate schema for a property name
G-->>A: proposal pending approval
A->>G: revise, then approve
G-->>A: approved schema stored
Note over A,TR: Import phase in the main system
A->>V: open Import asset type
V->>VM: loadApproved()
VM->>R: GET /schema-sources
R->>S: listApproved()
S->>GW: listApproved()
GW->>G: GET /api/v1/schemas
G-->>GW: approved schemas
GW-->>V: list shown
A->>V: select a schema
V->>VM: previewMapping()
VM->>R: GET /schema-sources/id/preview
R->>S: preview(id)
S->>GW: exportSchema(id)
GW->>G: GET /api/v1/schemas/id/export
G-->>GW: JSON schema
S->>MAP: toDraft(jsonSchema)
MAP-->>S: AssetTypeDraft
S-->>V: draft with attributes
A->>V: set searchable, tags, services, bookable
A->>V: confirm import
V->>VM: confirmImport()
VM->>R: POST /asset-types/import
R->>S: importType(draft, admin)
S->>REG: register(draft)
REG->>TR: save(AssetType, source id and version)
TR-->>REG: saved
REG-->>S: AssetType
S-->>V: asset type available for new assets
```

