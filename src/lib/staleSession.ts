// A login cookie can outlive its account (the account was removed, or the demo data was reset).
// The sign-in guard only checks the cookie's signature, so such a visitor got an empty app where
// every request failed, or bounced between / and /welcome. Clear the cookie, then start at Welcome.
export async function endStaleSession() {
  await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
  window.location.replace("/welcome");
}
