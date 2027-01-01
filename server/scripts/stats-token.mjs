// Prints a fresh token for the /stats/ page: 32 random bytes, far past
// guessing. Store it as the repository secret STATS_TOKEN and in your password
// manager: the page asks for it.
console.log(Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url"));
