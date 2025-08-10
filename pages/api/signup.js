// Example: pages/api/signup.js
export default function handler(req, res) {
  return res.status(403).json({ error: "New account creation is disabled." });
}
