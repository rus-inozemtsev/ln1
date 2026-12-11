# Entities

```mermaid
erDiagram
  User ||--o{ Membership : has
  Workspace ||--o{ Membership : has
  Workspace ||--o{ Team : has
  Team ||--o{ Status : has
  Team ||--o{ Issue : has
  Status |o--o{ Issue : has
  User ||--o{ Issue : creates
  User |o--o{ Issue : "assigned to"
```
