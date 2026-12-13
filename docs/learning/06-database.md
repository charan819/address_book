# 06: The Database (MongoDB + Mongoose + Docker)

## MongoDB in one minute
MongoDB stores **documents** (JSON-like objects) inside **collections** (like tables).
Our database `address-book` has 4 collections:

| Collection | One document is… | Model file |
|---|---|---|
| `users` | an account | `backend/src/models/User.js` |
| `contacts` | one contact, *including* its phones, emails, addresses | `models/Contact.js` |
| `tags` | one tag (name + colour) | `models/Tag.js` |
| `refreshtokens` | one logged-in session | `models/RefreshToken.js` |

A real contact document:
```json
{
  "_id": "6b1e…",
  "owner": "6b1d…",                  ← the user it belongs to
  "firstName": "Aarav", "lastName": "Sharma",
  "company": "Infosys", "jobTitle": "Software Engineer",
  "birthday": "1980-12-13T00:00:00Z",
  "phones": [ { "label": "mobile", "number": "+91 98765 98765", "isPrimary": true },
              { "label": "home",   "number": "040 98765158",    "isPrimary": false } ],
  "emails": [ … ], "addresses": [ … ],
  "tags": [ "6b1f…" ],               ← ids of Tag documents
  "isFavorite": true,
  "deletedAt": null,                 ← null = active; a date = in the trash
  "createdAt": "…", "updatedAt": "…"
}
```

## Mongoose: rules for the documents
MongoDB itself doesn't care what you store. **Mongoose** adds a *schema*: field types, required fields,
defaults, allowed values.
```js
const phoneSchema = new Schema({
  label: { type: String, enum: PHONE_LABELS, default: 'mobile' },
  number: { type: String, required: true, trim: true },   // String, so "+91" and leading zeros survive
  ...
```
The old app stored PIN codes and phones from `type="number"` inputs, so `040…` lost its leading zero.

## Design decision: embed or reference?
- **Embedded** (inside the contact): phones, emails, addresses. They belong to exactly one contact and are
  always shown with it, so one read gets everything.
- **Referenced** (store the id): tags. A tag is shared by many contacts and can be renamed in one place.
- **Owner reference**: each contact stores its `owner` id. This is what makes per-user security simple.

That's a classic interview question: *"When do you embed vs reference in MongoDB?"*

## Indexes: making queries fast
An index is like a book's index: Mongo can jump straight to matching documents.
```js
contactSchema.index({ owner: 1, deletedAt: 1, firstName: 1, lastName: 1 });   // "my active contacts by name"
tagSchema.index({ owner: 1, name: 1 }, { unique: true });                      // no duplicate tag names per user
userSchema: email: { unique: true }                                            // one account per email
refreshTokenSchema: expiresAt: { index: { expires: 0 } }                       // TTL: Mongo auto-deletes expired sessions
```

## Soft delete
"Delete" sets `deletedAt` instead of removing the document, so **Undo** and the **Trash** page are possible.
Every normal query includes `deletedAt: null`. "Delete forever" really removes it, and only from the trash.

## Docker: the database in a box
`docker-compose.yml` describes one container running the official `mongo:8` image, with port 27017 open and a
named volume `mongo-data` so the data survives restarts.
```bash
npm run db:up          # docker compose up -d     (start)
npm run db:down        # docker compose down      (stop, data kept)
docker compose down -v # stop AND delete all data
```
No MongoDB installation on Windows needed, and everyone gets the exact same version.

## Look inside
**MongoDB Compass** (GUI): connect to `mongodb://localhost:27017`, open `address-book` → `contacts`.

**Terminal** (`mongosh` inside the container):
```bash
docker exec -it address-book-mongo mongosh address-book
db.contacts.countDocuments()
db.contacts.find({ isFavorite: true }, { firstName: 1, lastName: 1 })
db.users.find({}, { passwordHash: 0 })          // passwordHash: 0 = hide that field
```

## Check yourself
1. What are a document and a collection?
2. Why are phones embedded but tags referenced?
3. What is an index and give one example from this project.
4. What is soft delete and what features does it enable?
5. Why run MongoDB in Docker?
