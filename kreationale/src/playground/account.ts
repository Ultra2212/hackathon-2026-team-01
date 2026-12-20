import { createClient } from "@supabase/supabase-js";

import { connectWorld } from "./world";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const form = document.querySelector<HTMLFormElement>("#marketAuth");

async function connect(form: HTMLFormElement) {
  const client = createClient(url, key, { auth: { flowType: "pkce" } });
  const input = form.querySelector("input")!;
  const button = form.querySelector("button")!;
  const status = form.querySelector("span")!;
  const { data: { session }, error } = await client.auth.getSession();
  if (error) throw error;
  if (session) {
    input.disabled = true;
    input.closest("label")!.hidden = true;
    button.textContent = "Sign out of market";
    Object.assign(window, { playgroundSupabase: client });
    window.dispatchEvent(new CustomEvent("market-ready", { detail: { db: connectWorld(client), uid: session.user.id } }));
  }
  client.auth.onAuthStateChange((_event, current) => {
    if (session?.user.id !== current?.user.id) location.reload();
  });
  form.hidden = false;
  form.onsubmit = async (event) => {
    event.preventDefault();
    button.disabled = true;
    try {
      if (session) {
        const result = await client.auth.signOut({ scope: "local" });
        if (result.error) throw result.error;
      } else {
        const result = await client.auth.signInWithOtp({
          email: input.value.trim(),
          options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: false },
        });
        if (result.error) throw result.error;
        status.textContent = "Open the email link in this browser to sign in.";
      }
    } catch {
      status.textContent = "Account request failed. Check your account and try again.";
    } finally {
      button.disabled = false;
    }
  };
}

if (form && url && key && !("playgroundSupabase" in window)) {
  void connect(form).catch(() => {
    form.hidden = false;
    form.textContent = "Online accounts unavailable. Solo play is available.";
  });
}
