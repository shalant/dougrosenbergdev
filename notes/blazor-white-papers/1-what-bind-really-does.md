# White paper 1: What `@bind` really does

**Question this answers:** when I write `@bind`, what code actually exists, and why do the modifiers behave the way they do?

## 1. Razor is a compiler, not a template language
A `.razor` file is compiled to an ordinary C# class that derives from `ComponentBase`. The `@` marks where Razor (or C#) takes over from HTML. The browser never sees `@bind`. It only gets a plain `<input>` with a value and an event listener, and Blazor routes the event back to your C#.

You can see the compiled output: build, then look under `obj/Debug/net10.0/generated/` for a `.razor.g.cs` file. Reading one generated file removes most of the mystery.

## 2. The expansion
`<input @bind="_name" />` is roughly sugar for two things:

```razor
<input value="@_name"
       @onchange="@(e => _name = (string)e.Value!)" />
```

- **Down (C# to browser):** the variable's value is rendered into the `value` attribute.
- **Up (browser to C#):** a DOM event fires, Blazor sends the event and the new value over the connection, and the handler stores it in the variable.

Real generated code goes through `BindConverter`, which formats the value for display and parses what the user typed. For `string` that is trivial. For `int`, `decimal`, `DateTime`, `DateOnly`, `bool` and enums it does real work: culture-aware parsing and formatting, and a failed parse leaves the old value in place.

## 3. The modifiers
| Modifier | Role | Note |
|---|---|---|
| `@bind:event="oninput"` | Choose the DOM event that triggers the upward half | Default is `onchange` (fires on blur or Enter for a text box) |
| `@bind:after="Method"` | Run code after the variable is assigned | .NET 7+. Runs later than the assignment, so it sees the new value |
| `@bind:get` / `@bind:set` | Split the two directions and take over the upward one | .NET 7+. `:set` replaces the assignment, so *you* store the value. Not combinable with `:after`; put extra work inside `:set` |
| `@bind:format` | Display format for dates | `DateTime` and `DateOnly` |
| `@bind:culture` | Culture for parsing and formatting | Rare |

**Colon vs dash:** `@bind:event` modifies a binding on an HTML element. `@bind-Value` (dash) binds a *component parameter* named `Value`.

## 4. Binding a component (`@bind-Value`)
`<SecretInput @bind-Value="setting.Value" />` needs the child component to expose a matching pair:

```csharp
[Parameter] public string? Value { get; set; }
[Parameter] public EventCallback<string?> ValueChanged { get; set; }
```

The parent passes `Value` down and supplies a `ValueChanged` handler that assigns the variable. Inside the child, call `await ValueChanged.InvokeAsync(newValue)` when something changes. A third, optional parameter, `ValueExpression` (`Expression<Func<T>>`), lets form validation work out which field this is.

Two-way binding is therefore not magic. It is *one-way data down plus a callback up*, repeated at each level. This is why a child must never assign its own `Value` parameter directly and expect the parent to see it.

## 5. Choosing between them
- Only need to react to a change: `@bind` + `:after`.
- Need to control storage (several things must happen atomically, validate, transform, ignore a value): `:get` + `:set`.
- Need live updates as the user types: `:event="oninput"`, and know the cost (paper 2).

## 6. Things that trip people up
- **A field or property only.** `@bind` must target something assignable, not a method call or a read-only expression.
- **`onchange` vs `oninput` timing** is the cause of most "Save button enables late" bugs.
- **Parse failure is silent.** Typing "abc" into an `int` box reverts the display on the next render; no exception.
- **Culture.** `type="date"` and `type="number"` use the invariant format by contract; a text box using the current culture does not.
- **Order of attributes doesn't matter.** The compiler merges them.

## Further reading
Microsoft Learn, "ASP.NET Core Blazor data binding" (search that title), and the `BindConverter` API reference.
