# 02: How to Read Code (just enough)

You don't need to *write* code from memory to understand this project. You need to *recognise* a few patterns.
Every example below is real code from this project.

## 1. Comments: the notes for humans
```js
// This is a comment. The computer ignores it.
/** This is also a comment, often describing the function below it. */
```
This project has lots of comments. **Read them first** in any file.

## 2. Variables: named boxes holding a value
```js
const BCRYPT_ROUNDS = 12;               // a number
const API = '/api/v1/contacts';         // text ("string")
let year = today.getUTCFullYear();      // `let` = may change later; `const` = never changes
```

## 3. Objects and arrays
```js
// Object = a thing with named properties (like a form with fields)
const DEMO = { name: 'Demo User', email: 'demo@example.com', password: 'demo12345' };
DEMO.email   // → 'demo@example.com'

// Array = an ordered list
const PHONE_LABELS = ['mobile', 'home', 'work', 'other'];
PHONE_LABELS[0]   // → 'mobile'  (counting starts at 0!)
```
JSON, the format the frontend and backend send each other, looks exactly like this.

## 4. Functions: named recipes
```js
export async function getContact(ownerId, id) {        // name + inputs ("parameters")
  const contact = await Contact.findOne({ _id: id, owner: ownerId });
  if (!contact) throw notFound('Contact');             // stop with an error
  return contact;                                      // the result ("return value")
}
```
Arrow functions are a shorter way to write a function:
```js
const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');
//    name      input  =>  what it returns
```

## 5. `if` and loops
```js
if (!user) { ... }            // "if there is no user..."  (! means NOT)
if (a && b) { ... }           // && means AND,  || means OR
for (const issue of issues) { ... }        // do something for each item
list.map((p) => p.number)                  // turn each item into something else
list.filter((p) => p.number.trim())        // keep only items that pass a test
```

## 6. `async` / `await`: waiting for slow things
Talking to the database or the network takes time. `await` means *"wait for this to finish, then continue"*.
```js
const user = await User.findOne({ email });   // wait for the database to answer
```
A function that uses `await` must be marked `async`.

## 7. `import` / `export`: sharing between files
```js
// in models/Contact.js
export const Contact = mongoose.model('Contact', contactSchema);

// in services/contactService.js
import { Contact } from '../models/Contact.js';   // ../ = "go up one folder"
```
When you see an import, you know exactly which file to open next.

## 8. Errors
```js
throw new AppError(404, 'NOT_FOUND', 'Contact not found');   // stop and report a problem
try { ... } catch (err) { ... }                               // "try this; if it fails, do that instead"
```

## 9. TypeScript (frontend): JavaScript + labels
TypeScript adds **types**: labels that say what kind of value something is. The editor then warns about mistakes.
```ts
export interface Phone {          // "a Phone always has these 3 fields"
  label: PhoneLabel;
  number: string;
  isPrimary: boolean;
}
readonly id = input<string>();    // <string> = "this holds text"
```

## 10. Angular templates (HTML with extras)
```html
{{ c.firstName }}                         <!-- show a value -->
@if (loading()) { <mat-progress-bar /> }  <!-- show only if... -->
@for (c of r.items; track c.id) { ... }   <!-- repeat for each item -->
(click)="delete(c)"                       <!-- when clicked, run this -->
[disabled]="saving()"                     <!-- set a property from a value -->
```

## How to read an unfamiliar file
1. Read the comment at the top: it says what the file is for.
2. Look at the `import`s: what does it use?
3. Look at the `export`s: what does it offer to other files?
4. Pick one function, read its name and inputs, then its `return`.
5. Follow one `import` into the next file. That's how you trace a feature.

## Practice
Open `backend/src/services/contactService.js` and find `trashContact`. Explain in one sentence what it does.
(Answer: it marks one of *your* contacts as deleted by setting `deletedAt` to now, or reports 404 if it isn't yours.)

## Check yourself
1. What's the difference between `const` and `let`?
2. What does `await` do, and why is it needed for database calls?
3. In `PHONE_LABELS[1]`, what value do you get?
4. What's the point of TypeScript types?
