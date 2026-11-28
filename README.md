# Vistula Task Manager Extended

**Student ID:** 73491  
**Application:** Vistula Task Manager Extended  
**Version:** 1.0.0

## Deployment

After enabling GitHub Pages, the application URL should be:

`https://USERNAME.github.io/vistula-task-manager-extended/`

Information JSON:

`https://USERNAME.github.io/vistula-task-manager-extended/info.json`

## Technologies

- HTML, CSS and JavaScript
- Git and GitHub Pages
- Supabase PostgreSQL
- Supabase REST API (PostgREST)

## Database structure

The demonstration database contains two tables:

### categories

| Column | Type | Purpose |
|---|---|---|
| id | BIGINT | Generated primary key |
| name | TEXT | Required, unique category name |

### tasks

| Column | Type | Purpose |
|---|---|---|
| id | BIGINT | Generated primary key |
| title | TEXT | Required task title |
| description | TEXT | Optional task description |
| completed | BOOLEAN | Defaults to false |
| category_id | BIGINT | Foreign key to categories.id |

The relationship is one-to-many: one category can be assigned to many tasks. Each task references one category through `tasks.category_id`. The foreign key ensures that a task cannot reference a category that does not exist.

## Setup instructions

1. Create a **new Supabase project** for this extended assignment. Do not reuse the database from Practical Assignment 1.
2. Open the Supabase SQL Editor and run the contents of `database.sql`.
3. In Supabase project settings, copy the Project URL and the public publishable key (or legacy anon key).
4. Put those values in `config.json`. Never put a service-role key or database password in this repository.
5. In Supabase, ensure the `public` schema is exposed to the Data API and that the `anon` role has the required table privileges. RLS policies are defined in `database.sql`.
6. Test the application locally using a local web server, then push the files to the new public GitHub repository.
7. Enable GitHub Pages for the repository (Deploy from a branch, `main`, root).

## REST API examples

Replace `PROJECT_URL` and `PUBLIC_KEY` with your own public project values.

```http
GET PROJECT_URL/rest/v1/categories?select=*
apikey: PUBLIC_KEY
Authorization: Bearer PUBLIC_KEY
```

```http
POST PROJECT_URL/rest/v1/categories
apikey: PUBLIC_KEY
Authorization: Bearer PUBLIC_KEY
Content-Type: application/json
Prefer: return=representation

{"name":"Research"}
```

```http
GET PROJECT_URL/rest/v1/tasks?select=*,categories(name)
apikey: PUBLIC_KEY
Authorization: Bearer PUBLIC_KEY
```

```http
GET PROJECT_URL/rest/v1/tasks?category_id=eq.1
GET PROJECT_URL/rest/v1/tasks?completed=eq.false
PATCH PROJECT_URL/rest/v1/tasks?id=eq.1
```

PATCH request body example:

```json
{"title":"Finish database lab","category_id":2}
```

IDs in examples are illustrative. Use IDs that exist in your database.

## Implemented functionality

- Load tasks and category names from Supabase.
- Create, edit, complete/incomplete, and delete tasks.
- Create categories.
- Assign and change task categories.
- Filter by category and completion status.
- Show task totals, completed and incomplete counts.
- `info.json` contains student ID, application name, and version.

## Team collaboration

Add the partner's statistics page through a Pull Request. After both repositories have their respective contributions, update this section with links to the two **merged** Pull Requests:

- Pull Request in this repository: TODO
- Pull Request in partner repository: TODO

## Security note

This is a public classroom demonstration. The publishable/anon key is intended for browser use, but it is not a secret. The permissive RLS policies in `database.sql` allow anyone to read and modify demonstration records. Do not store personal, confidential, or production data in this project. Use a separate Supabase project and never expose a service-role key.
