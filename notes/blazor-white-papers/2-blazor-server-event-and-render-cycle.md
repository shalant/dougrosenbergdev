# White paper 2: The Blazor Server event and render cycle

**Question this answers:** what happens, step by step, between a keystroke and a change on screen, and what does that cost or risk?

## 1. The architecture in one picture
Blazor Server runs your components **on the server**. The browser holds a thin script and a persistent connection (SignalR, usually a WebSocket) called the **circuit**. State (every component instance and every field in it) lives in server memory, tied to that circuit.

```
browser event --> SignalR --> server: handler runs --> render --> diff --> SignalR --> browser patches DOM
```

## 2. One interaction, in order
1. The user types or clicks. The browser script sends the event name, the target component and the new value to the server.
2. The server finds the component and runs your handler (`@onclick`, `@bind`'s setter, `:after`).
3. When the handler finishes, `ComponentBase` calls `StateHasChanged` for you (for event handlers it triggers on completion; for an `async` handler also at the first `await`).
4. The component re-runs its markup code, producing a new **render tree**.
5. Blazor **diffs** the new tree against the previous one and sends only the *changes* back.
6. The browser script applies them to the real DOM.

Rendering is cheap-ish; the expensive part is step 1 and 5: **a network round trip**. On a good connection that is tens of milliseconds. On a phone with a weak signal it can be seconds.

## 3. Consequences for binding
- `onchange` sends one message per edit (on blur). `oninput` sends **one per keystroke**. That is why `@bind:event="oninput"` feels responsive on fast connections and laggy on slow ones, and why you only use it where live reaction matters (enabling a Save button, search-as-you-type).
- Fixes for chatty inputs: a debounce (MudBlazor `DebounceInterval`, or a timer in your code), or keep `onchange` and accept the delay.
- MudBlazor's `MudTextField` updates on blur unless `Immediate="true"`, the same trade-off wearing a different name.
- **Non-event async work is invisible.** If you change a field from a timer or a background task, nothing re-renders until you call `await InvokeAsync(StateHasChanged)` (it must marshal onto the circuit's synchronization context, so a bare `StateHasChanged()` from another thread throws).

## 4. What a circuit is *not*
A circuit is **fragile state**. If the connection drops, Blazor tries to reconnect and shows the "Attempting to reconnect" UI. The server keeps a disconnected circuit for a limited time (defaults: **3 minutes**, and a cap on how many are retained). After that, or after an app restart or deploy, the circuit is gone and a reconnect becomes a **full page reload**. Anything held only in component fields, including a half-written story, is lost.

This is exactly the ArborKin story-invite problem. The fix was to keep a copy of the text **in the browser** (localStorage) as the user types, since the browser outlives the circuit. Rule of thumb: *anything a person would be upset to retype belongs somewhere that survives a lost circuit.*

## 5. Prerendering, and why it is off here
With prerendering on, the server renders static HTML first, then the circuit connects and renders **again** from scratch, a second, separate component instance. Typed values and `OnInitializedAsync` side effects can happen twice. ArborKin sets `prerender: false`. The cost is that the page is blank (a splash) until the circuit is up; the benefit is no double render and no flash.

## 6. Debugging this cycle
- **"My UI didn't update"**: did the change happen inside an event handler, or outside the circuit's context? If outside, use `InvokeAsync(StateHasChanged)`.
- **"My UI updates too often / is slow"**: count events (`oninput`, timers, `StateHasChanged` in loops). Consider `ShouldRender()` or splitting into smaller components.
- **"Works locally, laggy in production"**: your local round trip is ~0 ms. Test with browser throttling.
- **Tests:** bUnit runs the cycle in memory, so it can't see latency or reconnect loss. Playwright against the real app can, which is why the draft-saving tests use an offline toggle.

## Further reading
Microsoft Learn: "ASP.NET Core Blazor SignalR guidance", "ASP.NET Core Blazor component rendering", "Blazor hosting models" (read the Blazor Server sections).
