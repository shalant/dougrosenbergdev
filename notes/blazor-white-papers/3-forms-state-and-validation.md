# White paper 3: Forms, "dirty" state and validation in Blazor

**Question this answers:** how should a form track what changed, validate it, and tell the user, and where do hand-rolled approaches (like a `_dirty` flag) fit?

## 1. Two ways to build a form
**Hand-rolled:** plain inputs bound with `@bind`, a field such as `_dirty`, and your own validation. Simple, explicit, easy to read. Good for small screens like a settings page: change a value, set `_dirty = true`, enable Save.

**`EditForm`:** Blazor's built-in form model. You give it a model; it builds an `EditContext` that tracks which fields were modified, runs validators (`DataAnnotationsValidator` reads `[Required]`, `[StringLength]`, etc.) and exposes `ValidationMessage` for each field. Better when there are many fields and rules, or when you want standard behaviour for free.

| | Hand-rolled | `EditForm` |
|---|---|---|
| Dirty tracking | You write it | `EditContext.IsModified()` |
| Validation | Your code | Attributes or custom validators |
| Field identity | Implicit | `ValueExpression` identifies the field |
| Best for | Small, custom screens | Many fields, repeated rules |

## 2. Why `ValueExpression` matters
`EditForm` must know *which* field changed to attach a message to it. A bound component passes `ValueExpression`, an expression like `() => model.Name`, so the framework can read the field's identity at runtime. A custom input component that omits it will bind fine but will not take part in validation.

## 3. Dirty state is a design decision
A "dirty" flag is the cheapest honest signal that unsaved work exists. Choose it deliberately:
- **Set it on input**, not blur, if Save must react immediately (the reason `@bind:event="oninput"` shows up beside `:after`).
- **Clear it only after a successful save**, never on click, or a failed save will silently look finished. ArborKin's draft code follows this: the saved copy is cleared only after the submit succeeds.
- **Warn before leaving** with `NavigationLock` if losing the work would hurt.
- A **revert** path (compare with the original) avoids showing "unsaved" for a change that was undone.

## 4. Where validation belongs
Client-side feedback is for kindness. **Authority sits on the server**: services must refuse bad data whatever the UI did. ArborKin keeps one set of date-plausibility rules (`PlausibilityRules`) that both the form (warnings) and the services (errors) call, so they can't disagree. Rule: **a rule lives in one place and is called from both ends.**

Tiers worth distinguishing: *error* (refuse), *warning* (allow on second confirmation: "Save anyway"), *info*.

## 5. Concurrency and stale data
Two people editing the same record is a real case. The model carries a `RowVersion`; a save with an old version fails and the UI must say so and reload, never overwrite quietly. Forms that start from a loaded record should map from *the whole entity*, not a hand-built subset, or fields you didn't show get blanked (a real ArborKin bug class: building an update DTO by hand cleared a person's email).

## 6. Testing forms
- **bUnit** is fast but synchronous helpers (`Change()`, `Click()`) can discard the handler's `Task`; async binding (MudBlazor pushes values through async code) can then still look blank. Use awaited helpers when a later step depends on an earlier one.
- Find elements by position when the bug is a position shift, not by content, or the test re-finds the element and hides the bug.
- A real browser (Playwright) is the only thing that sees CSS layout, native form POSTs, cookies, and connection loss. Use it for the few flows where those are the risk.

## 7. A checklist before shipping a form
1. Does it work with one thumb on a phone (target size, keyboard type)?
2. What if the connection drops mid-typing?
3. What does a user see on a failed save?
4. What is the dirty/clear rule, and is it tested?
5. Does the server refuse what the UI forgot to?

## Further reading
Microsoft Learn: "ASP.NET Core Blazor forms overview", "Blazor forms validation", "NavigationLock".
